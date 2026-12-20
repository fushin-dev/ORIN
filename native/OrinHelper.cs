// The small Windows helper of the desk, for text shortcuts and the shelf. JSON lines on stdin and stdout; no shell,
// no other programs, no registry. Built with the C# compiler that comes with Windows (.NET Framework 4): see scripts/build-helper.cjs.
//
//   OrinHelper.exe --watch-focus <pid>   tells which window is in front (as a number only), passes on copied text
//                                        (never text a password manager marked as private), and answers "arm <n>".
//   OrinHelper.exe                       reads one request: {"operation":"paste","text":...,"expectedWindow":...,"accelerator":...}
//
// Answers carry a code; the desk turns codes into words in the language of the person.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

class OrinHelper {
 static readonly JavaScriptSerializer Json=new JavaScriptSerializer {MaxJsonLength=2097152,RecursionLimit=8};
 static readonly object OutputLock=new object();
 const int MaxText=100000;

 class Failure:Exception {public string Code;public Failure(string code):base(code){Code=code;}}
 static void Emit(object value){lock(OutputLock){Console.WriteLine(Json.Serialize(value));Console.Out.Flush();}}
 static string Str(Dictionary<string,object> d,string key){object v;if(!d.TryGetValue(key,out v)||!(v is string))throw new Failure("SHAPE");return (string)v;}

 [STAThread] static int Main(string[] args){
  Console.InputEncoding=new UTF8Encoding(false,true);Console.OutputEncoding=new UTF8Encoding(false);
  try{
   if(args.Length==2&&args[0]=="--watch-focus"){int pid;if(!int.TryParse(args[1],out pid)||pid<=0)throw new Failure("ARGS");Watch(pid);return 0;}
   if(args.Length!=0)throw new Failure("ARGS");
   var request=Json.DeserializeObject(ReadBounded()) as Dictionary<string,object>;
   if(request==null)throw new Failure("SHAPE");
   if(request.Keys.Any(k=>k!="operation"&&k!="text"&&k!="expectedWindow"&&k!="accelerator"))throw new Failure("SHAPE");
   if(Str(request,"operation")!="paste")throw new Failure("OPERATION");
   object result=Paste(request);
   Emit(new{@event="result",ok=true,data=result});return 0;
  }catch(Failure e){Emit(new{@event="result",ok=false,code=e.Code});return 1;}
  catch(Exception e){Emit(new{@event="result",ok=false,code="WINDOWS_API",hresult=e.HResult.ToString("X8")});return 1;}
 }
 static string ReadBounded(){
  var b=new StringBuilder();int c;
  while((c=Console.In.Read())!=-1&&c!='\n'){if(b.Length>=1048576)throw new Failure("LIMIT");b.Append((char)c);}
  if(b.Length==0)throw new Failure("INPUT");return b.ToString();
 }

 // ---------- watching: focus as a number, copied text, and "arm" requests ----------
 delegate void WinEvent(IntPtr hook,uint evt,IntPtr window,int objectId,int child,uint thread,uint time);
 static WinEvent FocusCallback;
 [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint min,uint max,IntPtr module,WinEvent callback,uint pid,uint tid,uint flags);
 [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr hook);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 static void Watch(int parent){
  FocusCallback=(h,e,w,o,c,t,m)=>{try{Emit(new{@event="focus",handle=w.ToInt64().ToString()});}catch{Application.Exit();}};
  IntPtr hook=SetWinEventHook(3,3,IntPtr.Zero,FocusCallback,0,0,0);
  if(hook==IntPtr.Zero)throw new Failure("FOCUS_WATCH");
  var context=new ApplicationContext();
  // Ends with the desk: a helper left behind would keep reading the clipboard for nobody.
  var timer=new System.Windows.Forms.Timer {Interval=2000};
  timer.Tick+=(s,e)=>{try{Process.GetProcessById(parent);}catch{context.ExitThread();}};timer.Start();
  var control=new ClipboardWatcher();AddClipboardFormatListener(control.Handle);
  Task.Run(()=>{
   try{string line;while((line=Console.In.ReadLine())!=null){int id;if(line.StartsWith("arm ")&&int.TryParse(line.Substring(4),out id))Arm(id);}}catch{}
   try{control.BeginInvoke((Action)(()=>context.ExitThread()));}catch{}
  });
  Emit(new{@event="focus",handle=GetForegroundWindow().ToInt64().ToString()});
  try{Application.Run(context);}finally{timer.Dispose();UnhookWinEvent(hook);control.Dispose();}
 }
 [DllImport("user32.dll")] static extern bool AddClipboardFormatListener(IntPtr window);
 [DllImport("user32.dll")] static extern bool RemoveClipboardFormatListener(IntPtr window);
 [DllImport("user32.dll")] static extern bool IsClipboardFormatAvailable(uint format);
 [DllImport("user32.dll")] static extern IntPtr GetClipboardData(uint format);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern uint RegisterClipboardFormat(string name);
 // The formats Windows and password managers use to keep a copy out of clipboard histories.
 static readonly uint NoMonitor=RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing"),InHistory=RegisterClipboardFormat("CanIncludeInClipboardHistory"),InCloud=RegisterClipboardFormat("CanUploadToCloudClipboard");
 class ClipboardWatcher:Control {
  readonly AutoResetEvent copied=new AutoResetEvent(false);
  // Read on its own thread: a program that is slow to hand over its copy must not hold up focus events.
  public ClipboardWatcher(){new Thread(()=>{while(true){copied.WaitOne();try{ReadCopiedText(IntPtr.Zero);}catch{}}}){IsBackground=true}.Start();}
  protected override void WndProc(ref Message m){if(m.Msg==0x031D)copied.Set();base.WndProc(ref m);}
  protected override void Dispose(bool disposing){if(IsHandleCreated)RemoveClipboardFormatListener(Handle);base.Dispose(disposing);}
 }
 static void ReadCopiedText(IntPtr owner){
  // Checked without opening the clipboard, so a paste of the desk is never held up here.
  if(IsClipboardFormatAvailable(NoMonitor)||!IsClipboardFormatAvailable(13))return;
  bool opened=false;for(int i=0;i<5&&!opened;i++){opened=OpenClipboard(owner);if(!opened)Thread.Sleep(20);}
  if(!opened)return;string text=null;
  try{
   if(IsClipboardFormatAvailable(NoMonitor))return;
   if(IsClipboardFormatAvailable(InHistory)){
    IntPtr flag=GetClipboardData(InHistory),value=flag==IntPtr.Zero?IntPtr.Zero:GlobalLock(flag);if(value==IntPtr.Zero)return;
    try{if(Marshal.ReadInt32(value)==0)return;}finally{GlobalUnlock(flag);}
   }
   IntPtr data=GetClipboardData(13),ptr=data==IntPtr.Zero?IntPtr.Zero:GlobalLock(data);if(ptr==IntPtr.Zero)return;
   try{text=Marshal.PtrToStringUni(ptr);}finally{GlobalUnlock(data);}
  }finally{CloseClipboard();}
  if(!string.IsNullOrWhiteSpace(text)&&text.Length<=MaxText)Emit(new{@event="clipboard",text=text});
 }
 // A text pasted by a shortcut is marked private, so it does not land on the shelf or in clipboard histories.
 static void MarkPrivate(){foreach(uint format in new[]{NoMonitor,InHistory,InCloud}){IntPtr zero=GlobalAlloc(0x42,(UIntPtr)4);if(zero!=IntPtr.Zero&&SetClipboardData(format,zero)==IntPtr.Zero)GlobalFree(zero);}}
 // Called the moment a key fires, while its modifier is still down. Windows swallows the letter, so the target sees a
 // bare Alt press; if Alt is released first the target opens its menu, and that menu eats the later Ctrl+V.
 // An unassigned key (0xE8) between press and release prevents this.
 const ushort MaskKey=0xE8;
 static void Arm(int id){
  bool modifier=new[]{18,91,92}.Any(k=>(GetAsyncKeyState(k)&0x8000)!=0);
  bool masked=modifier&&SendInput(2,new[]{Key(MaskKey,false),Key(MaskKey,true)},Marshal.SizeOf(typeof(Input)))==2;
  Emit(new{@event="armed",id=id,handle=GetForegroundWindow().ToInt64().ToString(),masked=masked});
 }

 // ---------- pasting ----------
 [StructLayout(LayoutKind.Sequential)] struct GuiThreadInfo{public int size,flags;public IntPtr active,focus,capture,menuOwner,moveSize,caret;public int left,top,right,bottom;}
 [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint thread,ref GuiThreadInfo info);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
 static bool InMenu(IntPtr window){uint pid;var info=new GuiThreadInfo();info.size=Marshal.SizeOf(typeof(GuiThreadInfo));return GetGUIThreadInfo(GetWindowThreadProcessId(window,out pid),ref info)&&(info.flags&0x4)!=0;}
 // Second line of defence when Alt was released before the mask arrived: leave menu mode with one Esc.
 static void LeaveMenu(IntPtr window,string accelerator){
  if(!accelerator.Split('+').Contains("Alt")||!InMenu(window))return;
  SendInput(2,new[]{Key(27,false),Key(27,true)},Marshal.SizeOf(typeof(Input)));
  var watch=Stopwatch.StartNew();while(InMenu(window)){if(watch.ElapsedMilliseconds>400)throw new Failure("MENU_OPEN");Thread.Sleep(10);}
 }
 [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr OpenProcess(uint access,bool inherit,uint pid);
 [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
 [DllImport("advapi32.dll",SetLastError=true)] static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
 // SendInput reports success even when Windows drops keys sent to an administrator window; access denied on its token shows that.
 static bool LooksElevated(IntPtr window){
  uint pid;GetWindowThreadProcessId(window,out pid);IntPtr process=OpenProcess(0x1000,false,pid);if(process==IntPtr.Zero)return false;
  try{IntPtr token;if(OpenProcessToken(process,8,out token)){CloseHandle(token);return false;}return Marshal.GetLastWin32Error()==5;}finally{CloseHandle(process);}
 }
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")] static extern bool OpenClipboard(IntPtr owner);
 [DllImport("user32.dll")] static extern bool CloseClipboard();
 [DllImport("user32.dll")] static extern bool EmptyClipboard();
 [DllImport("user32.dll")] static extern IntPtr SetClipboardData(uint format,IntPtr data);
 [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
 [DllImport("user32.dll")] static extern IntPtr GetClipboardOwner();
 [DllImport("kernel32.dll")] static extern IntPtr GlobalAlloc(uint flags,UIntPtr size);
 [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr memory);
 [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr memory);
 [DllImport("kernel32.dll")] static extern IntPtr GlobalFree(IntPtr memory);
 [StructLayout(LayoutKind.Sequential)] struct KeyboardInput{public ushort vk,scan;public uint flags,time;public UIntPtr extra;}
 [StructLayout(LayoutKind.Sequential)] struct MouseInput{public int x,y;public uint data,flags,time;public UIntPtr extra;}
 [StructLayout(LayoutKind.Explicit)] struct InputUnion{[FieldOffset(0)] public KeyboardInput keyboard;[FieldOffset(0)] public MouseInput mouse;}
 [StructLayout(LayoutKind.Sequential)] struct Input{public uint type;public InputUnion value;}
 [DllImport("user32.dll",SetLastError=true)] static extern uint SendInput(uint count,Input[] input,int size);
 static Input Key(ushort vk,bool up){return new Input{type=1,value=new InputUnion{keyboard=new KeyboardInput{vk=vk,flags=up?2u:0u}}};}
 static int TriggerKey(string accelerator){
  string key=accelerator.Split('+').Last();int n;
  if(key.StartsWith("F")&&int.TryParse(key.Substring(1),out n)&&n>=1&&n<=24)return 0x70+n-1;
  if(key.Length==1)return key[0];
  var names=new Dictionary<string,int>{{"Space",32},{"Insert",45},{"Home",36},{"End",35},{"PageUp",33},{"PageDown",34},{"Up",38},{"Down",40},{"Left",37},{"Right",39},{"Pause",19}};
  return names.ContainsKey(key)?names[key]:0;
 }
 static bool KeysDown(string accelerator){return new[]{16,17,18,91,92,TriggerKey(accelerator)}.Where(k=>k!=0).Any(k=>(GetAsyncKeyState(k)&0x8000)!=0);}
 static void WaitForRelease(string key){
  if(key.Length>100)throw new Failure("KEY");
  var watch=Stopwatch.StartNew();
  // A key touched again during the settle time restarts the wait instead of cancelling the paste.
  do{while(KeysDown(key)){if(watch.ElapsedMilliseconds>2500)throw new Failure("KEY_HELD");Thread.Sleep(15);}Thread.Sleep(35);}while(KeysDown(key));
 }
 // The text stays on the clipboard afterwards: putting the old copy back on a timer would race slow programs that read late.
 static object Paste(Dictionary<string,object> request){
  string text=Str(request,"text"),key=Str(request,"accelerator");long target;
  if(text.Length==0||text.Length>MaxText||text.IndexOf('\0')>=0||!long.TryParse(Str(request,"expectedWindow"),out target)||target<=0)throw new Failure("PASTE_INPUT");
  IntPtr window=new IntPtr(target);uint before=GetClipboardSequenceNumber();
  if(GetForegroundWindow()!=window)throw new Failure("FOCUS_CHANGED");
  WaitForRelease(key);LeaveMenu(window,key);
  if(GetForegroundWindow()!=window||GetClipboardSequenceNumber()!=before)throw new Failure("PASTE_RACE");
  using(var owner=new Control()){
   bool opened=false;for(int i=0;i<8&&!opened;i++){opened=OpenClipboard(owner.Handle);if(!opened)Thread.Sleep(20);}
   if(!opened)throw new Failure("CLIPBOARD_BUSY");
   IntPtr memory=IntPtr.Zero;
   try{
    if(GetForegroundWindow()!=window||GetClipboardSequenceNumber()!=before)throw new Failure("PASTE_RACE");
    byte[] bytes=Encoding.Unicode.GetBytes(text+"\0");memory=GlobalAlloc(0x42,(UIntPtr)bytes.Length);if(memory==IntPtr.Zero)throw new Failure("CLIPBOARD_MEMORY");
    IntPtr ptr=GlobalLock(memory);if(ptr==IntPtr.Zero)throw new Failure("CLIPBOARD_MEMORY");
    try{Marshal.Copy(bytes,0,ptr,bytes.Length);}finally{GlobalUnlock(memory);}
    if(!EmptyClipboard()||SetClipboardData(13,memory)==IntPtr.Zero)throw new Failure("CLIPBOARD_WRITE");memory=IntPtr.Zero;MarkPrivate();
   }finally{if(memory!=IntPtr.Zero)GlobalFree(memory);CloseClipboard();}
   uint ours=GetClipboardSequenceNumber();
   if(GetClipboardOwner()!=owner.Handle||GetForegroundWindow()!=window||KeysDown(key)||GetClipboardSequenceNumber()!=ours)throw new Failure("PASTE_RACE");
   var input=new[]{Key(17,false),Key(86,false),Key(86,true),Key(17,true)};
   if(SendInput(4,input,Marshal.SizeOf(typeof(Input)))!=4){SendInput(2,new[]{Key(86,true),Key(17,true)},Marshal.SizeOf(typeof(Input)));throw new Failure("INPUT_BLOCKED");}
   return new{characters=text.Length,targetElevated=LooksElevated(window)};
  }
 }
}
