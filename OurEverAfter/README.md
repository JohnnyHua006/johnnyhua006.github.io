# Our Ever After

`index.html` is the locked hub. Each trip has its own locked page in `<place>/<year>/`, like `hong-kong/2027/`, so we can go back to a place and keep both trips. They are all built from `src/`, which stays on the computer and is never committed.

- **Change something:** edit `src/`, run `node build.mjs`, commit every `index.html` it lists.
- **Add a trip:** copy a file in `src/trips/`, give it its own `path` (like `japan/2027`) and a new `id` (like `japan-2027`), change the rest, run `node build.mjs`. The `id` names the saved notes, so never change it after a trip is published. Hong Kong 2027 keeps the older id `hong-kong`.
- **Still deciding on a trip?** Give it `versions`, like `src/trips/2027-japan.js`: a list of named days, and which days each choice of dates and length uses. The page then shows tabs. Marks and notes follow a day into every version, so never rename a day after publishing. Which tab is open is only remembered on each phone.
- **On the hub,** the next trip is the main one. Later trips show under Future trips and move up by themselves.
- **Banner:** the hub shows the drawing for whichever trip is next. Each new destination needs its own drawing in `ART` in `src/app.js`, named by `art` in the trip file. Without one, the banner is a plain sunset sky.
- **Lost `src/`?** Put the password in `src/password.txt` and run `node build.mjs --unpack`.
- **Do not edit any `index.html` by hand.** The page around the lock is `shell.html`.

## Shared notes

Notes, ticks and added places save by themselves to Firebase (Firestore, free plan) and show up on both phones. They are encrypted before they leave the phone.

- The code and its key are in `src/sync.js`. **Never change or lose that key,** or the saved notes cannot be read. `--unpack` brings it back.
- The access rules are in `src/firestore.rules`. Paste them in the Firebase console under Firestore, **Rules**.
- Anyone who has the page password can read and change the notes.
- **Make our notes part of the page:** `node notes.mjs hong-kong` prints everything we typed, ticked and added. Work it into `src/trips/`, publish, then remove the added copies on the page. Ids that start with `x-` are places, `y-` are stops in a day, `z-` are list items, and `d-` is a day we picked for a place, and `m-` is a stop we moved or marked as a must or optional. `s-` is a place we marked. After publishing, `node notes.mjs --clear hong-kong list.json` clears the copies that are now in the page.
- **Stops in a day** can have a fifth part in the trip file: `'must'`, `'opt'`, or `'lock'` for things that cannot be moved on the page. Places can have `st: 'must'` or `st: 'opt'`.
- **Testing on this computer saves to the real notes.** Use `node notes.mjs --check` for a safe test.

## Map

Pins come from `at: [lat, lng]` and `day` in the trip file. The map is Leaflet with OpenStreetMap. A place we add on the page is looked up by name on OpenStreetMap, so only its name and area are sent there.

## Photo albums

Photos go in the trip's `album` folder, like `hong-kong/2027/album/`. On github.com in a phone browser: open the folder, **Add file**, **Upload files**, **Commit changes**. JPG is safest. Videos have to be under 25 MB.

Optional captions go in `captions.txt` in the same folder, one per line: `IMG_1234.jpg | Our first sunset`

**Photos in the album folders are not locked.** This repository is public, so anyone who finds the folder can see them.

**HEIC photos** do not show in most browsers. Convert them first at https://johnnyhua006.github.io/heic-to-jpg/ (works on a phone too).
