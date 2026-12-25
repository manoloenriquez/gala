// Demo content for local development. Everything here is SAMPLE content:
// creators are fictional, and every post and profile is flagged is_sample so the apps
// can label it. Real public landmarks carry no price or opening-hour claims.
// Fictional eateries are flagged is_sample and say so in their description.

export const CATEGORIES = [
  // id, slug, name, description, active
  [1, "restaurants", "Restaurants", "Meals worth planning around", true],
  [2, "cafes", "Cafés", "Coffee, tea and a good table", true],
  [3, "desserts", "Desserts", "Sweet stops and merienda", true],
  [4, "date-spots", "Date spots", "Places for two", true],
  [5, "hidden-gems", "Hidden gems", "Easy to miss, worth finding", true],
  [6, "attractions", "Attractions", "Parks, museums and landmarks", true],
  [7, "activities", "Activities", "Markets, walks and things to do", true],
  [8, "nightlife", "Bars & nightlife", "After dark", true],
  [9, "shopping", "Shopping", "Malls, shops and makers", true],
  // Future verticals: present in the taxonomy, hidden until launched.
  [20, "wellness", "Wellness", null, false],
  [21, "fashion", "Fashion", null, false],
  [22, "beauty", "Beauty", null, false],
  [23, "travel", "Travel", null, false],
];

export const NEIGHBORHOODS = [
  // id, slug, name, city, lat, lng
  [1, "bgc", "BGC", "Taguig", 14.5509, 121.0494],
  [2, "makati-cbd", "Makati CBD", "Makati", 14.5547, 121.0244],
  [3, "legazpi-village", "Legazpi Village", "Makati", 14.555, 121.017],
  [4, "salcedo-village", "Salcedo Village", "Makati", 14.56, 121.022],
  [5, "poblacion", "Poblacion", "Makati", 14.565, 121.031],
  [6, "rockwell", "Rockwell", "Makati", 14.565, 121.0365],
];

const SAMPLE_NOTE = "Sample listing for the Gala demo — not a real business.";

export const PLACES = [
  // Real public places: descriptive facts only.
  { slug: "ayala-triangle-gardens", name: "Ayala Triangle Gardens", category: "attractions", hood: "makati-cbd", lat: 14.5571, lng: 121.0244,
    address: "Ayala Ave cor. Paseo de Roxas, Makati",
    description: "A landscaped park in the middle of the Makati CBD, bounded by Ayala Avenue, Paseo de Roxas and Makati Avenue." },
  { slug: "bonifacio-high-street", name: "Bonifacio High Street", category: "shopping", hood: "bgc", lat: 14.5509, lng: 121.0509,
    address: "5th–9th Ave, Bonifacio Global City, Taguig",
    description: "An open-air retail strip with a long central lawn running through Bonifacio Global City." },
  { slug: "legazpi-sunday-market", name: "Legazpi Sunday Market", category: "activities", hood: "legazpi-village", lat: 14.5547, lng: 121.017,
    address: "Legazpi Active Park, Legazpi Village, Makati",
    description: "A weekly food and produce market held in a Legazpi Village park." },
  { slug: "the-mind-museum", name: "The Mind Museum", category: "attractions", hood: "bgc", lat: 14.553, lng: 121.045,
    address: "JY Campos Park, 3rd Ave, Bonifacio Global City, Taguig",
    description: "A science museum in Bonifacio Global City with hands-on galleries." },
  { slug: "ayala-museum", name: "Ayala Museum", category: "attractions", hood: "makati-cbd", lat: 14.5531, lng: 121.0237,
    address: "Makati Ave cor. De la Rosa St, Makati",
    description: "A museum of Philippine art and history at the edge of Greenbelt." },
  { slug: "greenbelt-park", name: "Greenbelt Park", category: "attractions", hood: "makati-cbd", lat: 14.5523, lng: 121.0216,
    address: "Greenbelt, Ayala Center, Makati",
    description: "A garden at the centre of the Greenbelt mall complex, with a chapel and water features." },
  { slug: "washington-sycip-park", name: "Washington SyCip Park", category: "hidden-gems", hood: "legazpi-village", lat: 14.5565, lng: 121.0157,
    address: "Legazpi St, Legazpi Village, Makati",
    description: "A small, shaded pocket park in Legazpi Village." },
  { slug: "burgos-circle", name: "Burgos Circle", category: "date-spots", hood: "bgc", lat: 14.5546, lng: 121.0461,
    address: "Forbestown Rd, Bonifacio Global City, Taguig",
    description: "A roundabout park ringed by restaurants and bars in Forbestown, BGC." },
  { slug: "power-plant-mall", name: "Power Plant Mall", category: "shopping", hood: "rockwell", lat: 14.565, lng: 121.0365,
    address: "Rockwell Center, Makati",
    description: "The shopping mall at the heart of Rockwell Center." },
  { slug: "manila-american-cemetery", name: "Manila American Cemetery and Memorial", category: "attractions", hood: "bgc", lat: 14.541, lng: 121.0503,
    address: "Lawton Ave, Fort Bonifacio, Taguig",
    description: "A World War II memorial and cemetery next to Bonifacio Global City. A place for quiet, respectful visits." },
  // Fictional sample places.
  { slug: "kape-lumen", name: "Kape Lumen", category: "cafes", hood: "legazpi-village", lat: 14.5552, lng: 121.0185, sample: true, price: 2,
    address: "Sample address, Legazpi Village, Makati", description: `A bright neighbourhood café. ${SAMPLE_NOTE}` },
  { slug: "ube-and-oak", name: "Ube & Oak", category: "desserts", hood: "bgc", lat: 14.5502, lng: 121.0525, sample: true, price: 2,
    address: "Sample address, BGC, Taguig", description: `Filipino desserts with a modern twist. ${SAMPLE_NOTE}` },
  { slug: "sisig-social", name: "Sisig Social", category: "restaurants", hood: "poblacion", lat: 14.565, lng: 121.03, sample: true, price: 2,
    address: "Sample address, Poblacion, Makati", description: `Sizzling plates and long tables. ${SAMPLE_NOTE}` },
  { slug: "mesa-alon", name: "Mesa Alon", category: "restaurants", hood: "salcedo-village", lat: 14.5605, lng: 121.0215, sample: true, price: 3,
    address: "Sample address, Salcedo Village, Makati", description: `Modern Filipino dinners. ${SAMPLE_NOTE}` },
  { slug: "terrace-26", name: "Terrace 26", category: "nightlife", hood: "bgc", lat: 14.5525, lng: 121.047, sample: true, price: 3,
    address: "Sample address, BGC, Taguig", description: `A rooftop bar with a skyline view. ${SAMPLE_NOTE}` },
  { slug: "lugaw-lab", name: "Lugaw Lab", category: "restaurants", hood: "makati-cbd", lat: 14.556, lng: 121.026, sample: true, price: 1,
    address: "Sample address, Makati CBD", description: `Comfort bowls for rainy days. ${SAMPLE_NOTE}` },
  { slug: "pagina-books", name: "Pagina Books & Coffee", category: "hidden-gems", hood: "rockwell", lat: 14.5645, lng: 121.0375, sample: true, price: 2,
    address: "Sample address, Rockwell, Makati", description: `A bookshop with a small coffee bar. ${SAMPLE_NOTE}` },
  { slug: "merienda-house", name: "Merienda House", category: "desserts", hood: "salcedo-village", lat: 14.559, lng: 121.023, sample: true, price: 1,
    address: "Sample address, Salcedo Village, Makati", description: `Afternoon snacks, the Filipino way. ${SAMPLE_NOTE}` },
];

// Fictional sample creators (flagged is_sample) and local dev accounts.
export const USERS = [
  { key: "bea", email: "bea@sample.gala.test", username: "bea_brews", name: "Bea Ramos", sample: true,
    bio: "Coffee notes from Legazpi to BGC." },
  { key: "joaquin", email: "joaquin@sample.gala.test", username: "joaquin_walks", name: "Joaquin Dela Cruz", sample: true,
    bio: "Parks, walks and slow Sundays." },
  { key: "mara", email: "mara@sample.gala.test", username: "mara_eats", name: "Mara Villanueva", sample: true,
    bio: "Filipino comfort food, one plate at a time." },
  { key: "nina", email: "nina@sample.gala.test", username: "nina_and_paolo", name: "Nina & Paolo", sample: true,
    bio: "Date ideas that aren't just dinner." },
  { key: "weekend", email: "weekend@sample.gala.test", username: "the_weekend_list", name: "The Weekend List", sample: true,
    bio: "Plans for Saturday, sorted." },
  { key: "lia", email: "lia@sample.gala.test", username: "lia_finds", name: "Lia Tan", sample: true,
    bio: "Small places, big finds." },
  // Local development accounts (not sample content; used for testing flows).
  { key: "alex", email: "alex@gala.test", username: "alex", name: "Alex", sample: false, bio: null },
  { key: "bianca", email: "bianca@gala.test", username: "bianca", name: "Bianca", sample: false, bio: null },
  { key: "mod", email: "mod@gala.test", username: "gala_mod", name: "Gala Moderator", sample: false, bio: null, role: "moderator" },
];

// status defaults to published. images reference supabase/seed-media/<key>.jpg.
export const POSTS = [
  { author: "bea", title: "The quiet corner table at Kape Lumen", category: "cafes", occasions: ["work", "solo"], budget: 2,
    places: ["kape-lumen"], tags: ["coffee", "pour-over", "work-friendly"], images: ["pour-over", "latte-art"], days: 1,
    caption: "Came for a pour-over, stayed three hours. Ask for the window seat if you need to focus — it's the only spot with a plug that isn't by the counter." },
  { author: "joaquin", title: "Sunday reset at Ayala Triangle", category: "attractions", occasions: ["solo", "weekend"], budget: 1,
    places: ["ayala-triangle-gardens"], tags: ["park", "walk", "free"], images: ["ayala-triangle", "ayala-triangle-2"], days: 2,
    caption: "Early mornings here are the best-kept secret of the CBD. Bring a coffee, do one slow loop under the trees, and watch the city wake up." },
  { author: "mara", title: "Sisig that actually sizzles", category: "restaurants", occasions: ["barkada"], budget: 2,
    places: ["sisig-social"], tags: ["sisig", "filipino-food", "poblacion"], images: ["sisig", "lechon"], days: 1,
    caption: "Order it with an egg on top and mix it while the plate is still loud. Great with a group — get the lechon kawali to share." },
  { author: "nina", title: "Halo-halo date that beats a dinner date", category: "date-spots", occasions: ["date-night"], budget: 2,
    places: ["ube-and-oak"], tags: ["halo-halo", "dessert", "date-idea"], images: ["halo-halo", "ube"], days: 3,
    caption: "Two spoons, one bowl. We split a halo-halo and an ube halaya and walked High Street after. Low-key, cheap, and somehow more fun than a fancy dinner." },
  { author: "weekend", title: "A Saturday plan for BGC, start to finish", category: "activities", occasions: ["weekend", "barkada"], budget: 2,
    places: ["the-mind-museum", "bonifacio-high-street", "burgos-circle"], tags: ["itinerary", "bgc", "weekend"],
    images: ["mind-museum", "high-street", "burgos-circle"], days: 4,
    caption: "10am: The Mind Museum (book ahead on weekends).\n1pm: Lunch and a long walk down High Street.\n5pm: Golden hour around Burgos Circle.\nSave this and swap in your own lunch spot." },
  { author: "lia", title: "A tiny park with a big quote", category: "hidden-gems", occasions: ["solo"], budget: 1,
    places: ["washington-sycip-park"], tags: ["hidden-gem", "park", "legazpi"], images: ["sycip-park"], days: 5,
    caption: "Most people walk right past it. Find the bench with the engraved quote — it's a nice two-minute pause between meetings." },
  { author: "bea", title: "Matcha that isn't too sweet", category: "cafes", occasions: ["solo", "work"], budget: 2,
    places: ["pagina-books"], tags: ["matcha", "bookshop", "rockwell"], images: ["latte-art", "bookshop"], days: 6,
    caption: "Ask for half sweet. Then pick a book from the shelf behind you — they let you read while you sip." },
  { author: "joaquin", title: "Legazpi Sunday Market: what to grab first", category: "activities", occasions: ["weekend", "family"], budget: 1,
    places: ["legazpi-sunday-market"], tags: ["market", "fruit", "breakfast"], images: ["legazpi-market", "bibingka"], days: 7,
    caption: "Go before 9 when it's cooler. Fruit first, then a warm bibingka for the walk around. Bring a tote bag and small bills." },
  { author: "mara", title: "Lugaw for a rainy Tuesday", category: "restaurants", occasions: ["solo"], budget: 1,
    places: ["lugaw-lab"], tags: ["comfort-food", "lugaw", "rainy-day"], images: ["arroz-caldo"], days: 2,
    caption: "Arroz caldo with extra toasted garlic and a squeeze of calamansi. Nothing fancy, exactly what you need." },
  { author: "nina", title: "Golden hour on the rooftop", category: "nightlife", occasions: ["date-night", "celebration"], budget: 3,
    places: ["terrace-26"], tags: ["rooftop", "cocktails", "skyline"], images: ["cocktail", "bgc-night"], days: 3,
    caption: "Get there before sunset and grab the corner by the railing. One drink, one view, then dinner somewhere else." },
  { author: "weekend", title: "Rainy-day plan: museum + merienda", category: "attractions", occasions: ["weekend", "family"], budget: 2,
    places: ["ayala-museum", "merienda-house"], tags: ["museum", "rainy-day", "merienda"], images: ["ayala-museum", "turon"], days: 8,
    caption: "The Ayala Museum takes a slow afternoon. Afterwards, turon and calamansi juice around the corner." },
  { author: "lia", title: "The garden inside Greenbelt", category: "hidden-gems", occasions: ["solo", "date-night"], budget: 1,
    places: ["greenbelt-park"], tags: ["garden", "makati", "walk"], images: ["greenbelt"], days: 9,
    caption: "Between all the malls there's a proper garden. Weeknights are calm — good for a walk after work." },
  { author: "mara", title: "Sinigang done right", category: "restaurants", occasions: ["family"], budget: 3,
    places: ["mesa-alon"], tags: ["sinigang", "filipino-food", "family-dinner"], images: ["sinigang", "adobo"], days: 10,
    caption: "Sour enough to make you squint, in the best way. The adobo is the sleeper hit — order both and share." },
  { author: "bea", title: "Croissant run before the office", category: "cafes", occasions: ["work"], budget: 2,
    places: ["kape-lumen"], tags: ["pastry", "breakfast", "coffee"], images: ["croissant", "iced-coffee"], days: 11,
    caption: "They come out of the oven around 8. Pair with an iced latte if it's already hot out." },
  { author: "joaquin", title: "A quiet morning at the American Cemetery", category: "attractions", occasions: ["solo"], budget: 1,
    places: ["manila-american-cemetery"], tags: ["history", "memorial", "quiet"], images: ["american-cemetery"], days: 12,
    caption: "Not a hangout spot — a place for reflection. The museum building gives good context before you walk the grounds. Dress and act respectfully." },
  { author: "nina", title: "Merienda date under ₱500", category: "date-spots", occasions: ["date-night"], budget: 1,
    places: ["merienda-house"], tags: ["merienda", "budget", "date-idea"], images: ["turon", "buko-pie", "calamansi"], days: 6,
    caption: "Turon, buko pie and two calamansi juices. Proof that a good date doesn't have to be expensive." },
  { author: "weekend", title: "Power Plant on a rainy weekend", category: "shopping", occasions: ["weekend", "family"], budget: 2,
    places: ["power-plant-mall"], tags: ["mall", "rockwell", "rainy-day"], images: ["power-plant"], days: 13,
    caption: "Calmer than most malls. Do a slow lap, then end at the bookshop café nearby." },
  { author: "lia", title: "Ensaymada worth crossing the city for", category: "desserts", occasions: ["solo", "family"], budget: 1,
    places: ["merienda-house"], tags: ["ensaymada", "bakery", "pasalubong"], images: ["ensaymada"], days: 14,
    caption: "Soft, buttery, generous on the sugar. Buy two — one for now, one for whoever you're going home to." },
  { author: "mara", title: "Tapsilog at any hour", category: "restaurants", occasions: ["barkada", "solo"], budget: 1,
    places: ["lugaw-lab"], tags: ["silog", "breakfast", "filipino-food"], images: ["tapsilog"], days: 15,
    caption: "Garlic rice, egg, tapa. The classic, done properly. Their vinegar dip is the move." },
  { author: "joaquin", title: "BGC after dark, on foot", category: "activities", occasions: ["date-night", "barkada"], budget: 1,
    places: ["bonifacio-high-street", "burgos-circle"], tags: ["night-walk", "bgc", "free"], images: ["bgc-night", "high-street-2"], days: 16,
    caption: "Start at High Street, wander up to Burgos Circle. Wide sidewalks, lots of light, and free." },
  { author: "bea", title: "Bookshop coffee, no laptop", category: "hidden-gems", occasions: ["solo"], budget: 2,
    places: ["pagina-books"], tags: ["bookshop", "coffee", "slow"], images: ["bookshop", "pour-over"], days: 18,
    caption: "A rule I keep here: no laptop, one book, one cup. Best hour of my week." },
  { author: "weekend", title: "Makati skyline from the right angle", category: "attractions", occasions: ["date-night", "celebration"], budget: 3,
    places: ["terrace-26"], tags: ["skyline", "night", "photo-spot"], images: ["makati-skyline", "cocktail"], days: 20,
    caption: "For the skyline shot, face west just after sunset. Bring a friend who's patient with photos." },
  { author: "mara", title: "Lumpia for the barkada", category: "restaurants", occasions: ["barkada", "celebration"], budget: 2,
    places: ["sisig-social"], tags: ["lumpia", "sharing", "filipino-food"], images: ["lumpia", "pancit"], days: 22,
    caption: "Order the lumpia platter and pancit for the table, then add mains. Feeds six comfortably." },
  { author: "lia", title: "Poblacion side streets", category: "hidden-gems", occasions: ["barkada", "weekend"], budget: 2,
    places: ["sisig-social"], tags: ["poblacion", "street", "walk"], images: ["poblacion", "makati-street"], days: 25,
    caption: "Skip the main strip for a block or two. The side streets have the smaller, friendlier spots." },
  { author: "nina", title: "Skyline picnic idea (no reservation needed)", category: "date-spots", occasions: ["date-night", "weekend"], budget: 1,
    places: ["bonifacio-high-street"], tags: ["picnic", "date-idea", "free"], images: ["bgc-skyline", "high-street"], days: 27,
    caption: "Pack sandwiches, find a bench along the lawn, watch the towers light up. Total cost: whatever you put in the basket." },
  { author: "weekend", title: "The city-wide ube crawl", category: "desserts", occasions: ["weekend", "barkada"], budget: 2,
    places: ["ube-and-oak", "merienda-house"], tags: ["ube", "dessert", "food-crawl"], images: ["ube", "halo-halo"], days: 29,
    caption: "Two stops, one colour. Start with ube halaya, end with halo-halo. Bring friends to split." },
];

// A couple of non-published posts so moderation and drafts have something to show.
export const EXTRA_POSTS = [
  { author: "alex", status: "pending", title: "Weekday lunch at Lugaw Lab", category: "restaurants", occasions: ["work"], budget: 1,
    places: ["lugaw-lab"], tags: ["lunch"], images: ["arroz-caldo"], days: 0,
    caption: "Quick lunch spot near the office. (Dev account post — waiting for review.)" },
  { author: "bianca", status: "pending", title: "Calamansi juice everywhere", category: "cafes", occasions: [], budget: 1,
    places: [], tags: ["drinks"], images: ["calamansi"], days: 0,
    caption: "A post with no place attached — posts don't have to be about a location. (Dev account post.)" },
  { author: "alex", status: "draft", title: "Draft: museum notes", category: "attractions", occasions: [], budget: null,
    places: ["ayala-museum"], tags: [], images: ["ayala-museum"], days: 0, caption: "Still writing this one." },
];

export const COLLECTIONS = [
  { owner: "nina", title: "Date nights in BGC", description: "Places we'd go again.", public: true,
    posts: ["Halo-halo date that beats a dinner date", "Golden hour on the rooftop", "Skyline picnic idea (no reservation needed)", "BGC after dark, on foot"] },
  { owner: "bea", title: "Work-friendly cafés", description: "Good coffee, good plugs.", public: true,
    posts: ["The quiet corner table at Kape Lumen", "Matcha that isn't too sweet", "Croissant run before the office"] },
  { owner: "weekend", title: "Rainy-day plans", description: null, public: true,
    posts: ["Rainy-day plan: museum + merienda", "Power Plant on a rainy weekend", "Lugaw for a rainy Tuesday"] },
  { owner: "alex", title: "Try this month", description: "Private list.", public: false,
    posts: ["Sisig that actually sizzles", "Legazpi Sunday Market: what to grab first"] },
];

// Who saved what (real rows → honest save counts).
export const SAVES = {
  bea: ["Sunday reset at Ayala Triangle", "Halo-halo date that beats a dinner date", "A Saturday plan for BGC, start to finish", "Lugaw for a rainy Tuesday", "Ensaymada worth crossing the city for"],
  joaquin: ["The quiet corner table at Kape Lumen", "Sisig that actually sizzles", "A Saturday plan for BGC, start to finish", "Golden hour on the rooftop"],
  mara: ["Halo-halo date that beats a dinner date", "A tiny park with a big quote", "A Saturday plan for BGC, start to finish", "Croissant run before the office", "Merienda date under ₱500"],
  nina: ["Sisig that actually sizzles", "A Saturday plan for BGC, start to finish", "The garden inside Greenbelt", "Legazpi Sunday Market: what to grab first", "The city-wide ube crawl"],
  weekend: ["Sunday reset at Ayala Triangle", "Halo-halo date that beats a dinner date", "Sisig that actually sizzles", "Bookshop coffee, no laptop"],
  lia: ["The quiet corner table at Kape Lumen", "Golden hour on the rooftop", "A Saturday plan for BGC, start to finish", "Sunday reset at Ayala Triangle", "Sisig that actually sizzles"],
  alex: ["Sisig that actually sizzles", "Legazpi Sunday Market: what to grab first"],
  bianca: ["Halo-halo date that beats a dinner date"],
};

export const REPORTS = [
  { reporter: "bianca", post: "Makati skyline from the right angle", reason: "misleading", details: "Dev seed report: says the photo is from the rooftop but looks like a different building." },
];

export const SUGGESTIONS = [
  { by: "alex", name: "Salcedo Saturday Market", hood: "salcedo-village", category: "activities",
    address: "Jaime C. Velasquez Park, Salcedo Village, Makati", notes: "Dev seed suggestion: weekly market in Salcedo." },
];
