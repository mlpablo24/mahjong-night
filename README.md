# Mahjong Night

Hong Kong-style mahjong for four, in the browser. No accounts, no downloads: open the page, type a name, start a table and send friends the invite link. Bots fill empty seats. Works on phones and desktops.

## How online play works

- The host's browser runs the game. Friends' browsers connect straight to it (WebRTC, via [PeerJS](https://peerjs.com)); the PeerJS service only introduces the browsers to each other.
- Each player only ever receives their own hand. Other hands and the wall are never sent to them.
- Everything a browser receives from another player is treated as untrusted: size limits, rate limits, allowed-move checks, and markup characters are stripped before anything is shown.
- The page runs under a strict Content Security Policy: it only loads its own files and only talks to the PeerJS service. No analytics, no cookies, no third-party fonts.
- Like a video call, players at the same table can see each other's internet (IP) address.

## Credits

- Tile sounds: recordings by [T-STUDIO](https://tnosite.com/en/), used under their terms for use in games. Please don't extract or redistribute them separately.
- [PeerJS](https://github.com/peers/peerjs) 1.5.5, MIT licence (see `peerjs-LICENSE.txt`).
- Fonts: Sora and Noto Serif SC, SIL Open Font License 1.1.
