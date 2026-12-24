# Swing Party

Bowling, tennis, home runs, golf and boxing on a TV, with phones as the controllers.

1. Open the site on the TV, or on a computer connected to it.
2. Scan the QR code with each phone, or open the site there and type the five letters.
3. Allow motion when the phone asks, then swing.

The site is plain HTML and JavaScript with no build step: serve this folder over HTTPS.

- `link.js` connects the phones to the TV
- `pad.js` is the phone controller, `tv.js` the big screen
- `turns.js` holds bowling, home runs and golf; `versus.js` holds tennis and boxing
- `engine.js`, `light.js`, `people.js`, `nature.js` and `venues.js` draw the 3D world

Uses three.js, PeerJS and qrcode-generator (MIT), the Lilita One and Nunito fonts (SIL Open Font License), and sky light from Poly Haven (CC0). PeerJS's free public server introduces the devices to each other.
