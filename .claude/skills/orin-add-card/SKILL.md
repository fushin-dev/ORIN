---
name: orin-add-card
description: Add a card to the ORIN desk (a program, file, folder or web address), change one, or list the cards. Use when the user says "add this to ORIN", "make an ORIN card", "put it on my desk", "ORIN'e ekle", "ORIN kartı yap", "masaya koy", or when a project you just set up should get a card.
---

# Add a card to ORIN

ORIN takes cards from outside through its **card inbox**: a small JSON file per card in `<profile>\card-inbox`. When ORIN is running it takes the card in within a few seconds; otherwise on its next start. ORIN checks every card with the same rules as its own **+** button, so a wrong card is refused, never half added.

Never edit `cards.json` yourself: a running ORIN would write over it.

## 1. Find out what the card is

Ask only for what you cannot work out yourself:

- **name**: 1 to 24 characters, what the person calls it.
- **target**: a full Windows path that starts with a drive letter (`C:\...`) to a program, file or folder that exists, or a web address that starts with `http://` or `https://`. Network paths (`\\server\...`) are not allowed.
- **subtitle** (optional): a short note, at most 40 characters.
- **icon** (optional): one of `rocket code music globe cube mic book gamepad spark shield folder camera calendar cloud leaf pin mail palette terminal clock heart sums`. If you leave it out, the script picks one from the target.
- **color** (optional): the card's light, like `#8fd6c2`.

## 2. Hand it in

**If you are inside the ORIN repository** (it has `scripts/add-card.cjs`), use the script. It checks everything first and prints one line of JSON:

```
node scripts/add-card.cjs --name "Notes" --target "D:\Notes" --subtitle "Every idea" --icon book
node scripts/add-card.cjs --name "Docs" --target "https://example.com/docs"
node scripts/add-card.cjs --list
```

- `{"ok":true,...}`: done. Tell the person the card will appear on the desk in a few seconds, or when ORIN next starts.
- `{"ok":false,"error":...}`: fix what the error says and try again. Do not work around it.
- To change an existing card, run `--list`, then hand in the same `--id` with the new values. A hidden card stays hidden.
- `--data <folder>` only if the person starts ORIN with `--data=<folder>`.

**If there is no repository** (ORIN was installed with the installer), write the file yourself:

- Folder: `%APPDATA%\ORIN\card-inbox\`. Create it if it is missing.
- File name: the card's id plus `.json`, such as `notes-3fa2c1.json`.
- The id uses only `a-z`, `0-9` and `-`, at most 60 characters. Make it from the name plus a few random hex characters, so it does not replace another card by accident.
- Content: exactly these fields, nothing else:

```json
{"id":"notes-3fa2c1","name":"Notes","subtitle":"Every idea","icon":"book","color":"#8fd6c2","kind":"file","target":"D:\\Notes"}
```

`kind` is `"file"` for a path and `"link"` for a web address. Write the file in one go, as UTF-8.

## 3. Check

- A few seconds later the file is gone from `card-inbox`: the card is on the desk.
- The file became `<id>.refused`: ORIN refused it. The reason is in `%APPDATA%\ORIN\orin.log`. Fix the card, hand it in again with a new file, and delete the `.refused` file.
- The file is still there: ORIN is not running. It takes it in on its next start.

## Do not

- Do not write `cards.json`, settings or any other file of ORIN.
- Do not hand in a target the person did not ask for, and never a script or a command line as a target: a card only opens a path or a web address.
- Do not add more than the person asked for. ORIN holds at most 200 cards.
