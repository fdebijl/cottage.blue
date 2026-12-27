A virtual living room for the Atmosphere

### Overview
Each person has an avatar, and a singular room that they can decorate, paint and use as they see fit. In this room they can hang out with their friends, 
chat and generally shoot the shit. The avatar and room customization should be very in-depth, to the point that Cottage.blue could almost be used as a interior design tool.
Avatar customization involves the size, shape and color of the player character, a wide range of clothing and accessories, facial features and wing design.
The other facet driving customization should be the room: players should have access to an incredibly deep amount of customization for their room: wall paper, paint, window size/style/placement, doors, placement of furniture (more on that later), posters, choice of flooring, etc. etc.

### Art style
The art style is Storybook: cottagecore isometric pixel art with brown ink outlines and an earthy, autumnal palette. See [ART_DIRECTION.md](ART_DIRECTION.md) for the full guide. Variants of this style (Blossom, Snowed-in, etc.) are a later nice-to-have for seasonal events, and only affect the garden and possibly the static parts of the walls. The camera is static, it can not be rotated or moved at all. The one exception is mobile: if the room is too small to use there, which is likely, the camera zooms in and follows the player's moth.
Only walls facing the player will be visible, and the whole game takes place on a grid. I don't think the room should hover in a black void, instead, the outside of the room should be a sprawling garden that goes out way past the edge of the screen.

Avatars should be a cute lil moth, with three body types to choose from: Luna, Pip and Atlas. See [the moths](ART_DIRECTION.md#the-moths) in the art direction.

### Economy and gameplay
Players start with some basic furniture, and a generous amount of in-game currency. There's of course a store that lets them buy more furniture. This in-game currency can, crucially, not be bought with real money (and this should NEVER be the case). Instead, players get an allowance for every day they log in, and can earn more by playing minigames. These could be comically quotidian, or perhaps related to other parts of the atmosphere.

List of potential minigames:
- Shitpost Simulator
  1-8 players
  Cards against humanity/Mad libs style game with image and word cards drawn at random. In singleplayer, we'll have a light classifier or static ruleset for scoring, in multiplayer, people vote for the best combination.
- Whose Skeet Is It Anyway?
  1-8 players
  Match a skeet from a person you follow to the right poster
- Mid or Hit
  1-8 players
  Two random, real posts: guess which one got more likes
- Night Shift At The Lamp Shop
  1 player
  Grocery Store Simulator, but the titular lamps are drawing you in at every stage


### Tech stack and data model
As much data as possible should live in the user's atproto repo, such that a different appview could also consume the room and avatar lexicon for their own purposes (for example, a small room display on the users BlueSky profile). Real-time interactions and economy data are handled by websockets and our own data.

We'll need the following, at least:
- A web client. Use any framework you like, or go bare Typescript + HTML. Given the complexity of this project, I think a framework of some kind makes sense.
- An API to handle real-time data, syncing with the user's repo and storing our own records. I'm open to this being a monolith, or three separate services for easier scaling.
- A database

### To touch on
- Any integrations with bsky? NPC's from people you follow barging in the room and shouting their latest skeet?
- What fun emergent gameplay can we enable in the rooms? Probably physics based?
- Widgets: I think an embeddable version of the room would be very funny

### Open questions
See [GAPS.md](GAPS.md) for the decisions made so far.
- What is there to do when you're alone? ([gap 9](GAPS.md#9-playing-alone))
- Rooms start at 8 × 8 tiles. Do we want multiple layouts, or sizes that are adjustable within some bounds?
- Do we publish room data in a repo or in a space, to more tightly allow who can view this room data?
- How can we make the room lexicon generic enough that other appviews can consume it, if they want?
- Should the architecture allow for more than one room, for futureproofing?
- What infrastructure do we need to interface with the jetstream?
- Should we have our own PDS, or do we rely on other PDS' for account registration?
