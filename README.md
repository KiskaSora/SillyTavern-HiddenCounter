# SillyTavern-HiddenCounter
A counter for hidden messages in SillyTavern chats
# Hidden Messages Counter

A simple SillyTavern extension that shows how many messages are hidden in your current chat.

## Features

- Displays hidden messages count in the Extensions menu
- Shows format: "hidden / total messages"
- Updates when opened and on chat events while open, with a 3-second fallback for /hide and /unhide
- Colored gradient when messages are hidden
- <img width="364" height="512" alt="image" src="https://github.com/user-attachments/assets/32d4c283-8f83-43b9-95e4-eaea06c77ce4" />


## Installation

### Auto-install
1. Open SillyTavern
2. Click Extensions (cube icon)
3. Click "Install Extension"
4. Paste URL: `(https://github.com/KiskaSora/SillyTavern-HiddenCounter)`
5. Click OK

### Manual install
1. Download this repository
2. Extract to `SillyTavern/data/default-user/extensions/hidden-counter/`
3. Restart SillyTavern

## Usage

Open the Extensions menu to see the counter. It shows:
- Gray background = No hidden messages
- Colored gradient = Messages are hidden
- Format: 👻 X / Y (X hidden out of Y total)

Use `/hide` and `/unhide` commands to manage message visibility.

## License

KiskaSora
