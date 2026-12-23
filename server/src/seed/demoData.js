// Fictional demonstration content. Everyone here is invented, and every address uses the
// reserved ".example" domain, so nothing can ever be delivered to a real person.


export const DESTINATIONS = [
  // The first few reuse a catalogue record when one with the same slug already exists.
  ['hunza-valley', 'Hunza Valley', 'Pakistan', 'Gilgit-Baltistan', 'Apricot orchards beneath Rakaposhi.', 'Terraced orchards, old forts and glacier views along the Karakoram Highway.', 'hunza-valley.jpg', 'April to October', 45000, 36.3167, 74.65, ['Mountains', 'Heritage']],
  ['skardu', 'Skardu', 'Pakistan', 'Gilgit-Baltistan', 'Cold desert, clear lakes, giant peaks.', 'A high valley where sand dunes, turquoise lakes and the road to the Karakoram giants meet.', 'destinations/skardu-placeholder.jpg', 'May to September', 52000, 35.2971, 75.6333, ['Mountains', 'Nature']],
  ['fairy-meadows', 'Fairy Meadows', 'Pakistan', 'Gilgit-Baltistan', 'A green shelf facing Nanga Parbat.', 'A pine-edged alpine meadow reached by jeep track and a walk, with Nanga Parbat filling the view.', 'hiking.jpg', 'May to September', 48000, 35.3856, 74.5792, ['Mountains', 'Nature']],
  ['naran', 'Naran', 'Pakistan', 'Khyber Pakhtunkhwa', 'River mornings and high lakes.', 'A Kaghan Valley town on the Kunhar River and the usual base for Lake Saif ul Malook and Babusar Pass.', 'kayak.jpg', 'June to September', 32000, 34.9093, 73.6507, ['Mountains', 'Nature']],
  ['swat', 'Swat Valley', 'Pakistan', 'Khyber Pakhtunkhwa', 'Rivers, forests and Gandhara history.', 'Green valleys, Buddhist archaeological sites and cool forest walks around Malam Jabba and Kalam.', 'sunset-hike.jpg', 'April to October', 30000, 35.2227, 72.4258, ['Mountains', 'Heritage']],
  ['neelum-valley', 'Neelum Valley', 'Pakistan', 'Azad Kashmir', 'Wooden villages above a fast river.', 'A long, forested Kashmir valley of timber houses, waterfalls and riverside guest houses.', 'hiking.jpg', 'May to September', 34000, 34.5891, 73.9106, ['Mountains', 'Nature']],
  ['murree', 'Murree', 'Pakistan', 'Punjab', 'Pine air, close to Islamabad.', 'A hill station of pine forest paths and ridge views, an easy escape from Islamabad.', 'sunset-hike.jpg', 'All year', 18000, 33.907, 73.3943, ['Mountains', 'Nature']],
  ['ubud-bali', 'Ubud, Bali', 'Indonesia', 'Bali', 'Rice terraces and slow mornings.', 'A creative hill town surrounded by rice terraces, temples and wellness retreats.', 'bali-ubud.jpg', 'April to October', 120000, -8.5069, 115.2625, ['Nature', 'Heritage']],
  ['amalfi-coast', 'The Amalfi Coast', 'Italy', 'Campania', 'Lemon groves above the sea.', 'Pale villages stacked into the cliffs, coastal paths and long lunches by the water.', 'amalfi-coast.jpg', 'May to October', 220000, 40.6333, 14.6029, ['Coast']],
  ['rome', 'Rome', 'Italy', 'Lazio', 'Ancient streets and evening light.', 'Ruins, piazzas and neighbourhood trattorias, best explored on foot.', 'home/rome.jpg', 'April to June', 210000, 41.9028, 12.4964, ['Cities', 'Heritage']],
  ['switzerland', 'Switzerland', 'Switzerland', 'Bernese Oberland', 'Lakes, trains and high pasture.', 'Mountain railways, clear lakes and well-marked trails between alpine villages.', 'home/destinations/switzerland.jpg', 'June to September', 320000, 46.6863, 7.8632, ['Mountains', 'Nature']],
  ['japan', 'Japan', 'Japan', 'Kansai', 'Temples, gardens and careful food.', 'Quiet temple gardens, wooden streets and seasonal cooking around Kyoto.', 'home/japan.jpg', 'March to May', 290000, 35.0116, 135.7681, ['Cities', 'Heritage']],
];

// slug, name, destination, days (0.x = part of a day), price, difficulty, places per departure, image, weekdays, summary, itinerary, includes
const LAND = ['Local guide', 'Transport during the tour', 'Bottled water'];
const STAY = ['Shared accommodation', 'Breakfast and dinner', ...LAND];
export const TOURS = [
  ['demo-hunza-blossom-tour', 'Hunza Blossom and Forts Tour', 'hunza-valley', 5, 68000, 'Easy', 12, 'hunza-valley.jpg', [5, 6], 'Forts, orchards and Attabad Lake at an easy pace.', ['Arrive in Karimabad and walk the bazaar.', 'Visit Baltit and Altit forts.', 'Boat on Attabad Lake and lunch in Gulmit.', 'Passu Cones viewpoint and a village kitchen.', 'Sunrise at Eagle’s Nest, then departure.'], STAY],
  ['demo-skardu-lakes-tour', 'Skardu Lakes and Cold Desert', 'skardu', 6, 89000, 'Moderate', 10, 'destinations/skardu-placeholder.jpg', [5, 6], 'Shangrila, Satpara and the dunes of Katpana.', ['Arrive in Skardu and settle in.', 'Shangrila and Upper Kachura lakes.', 'Satpara Lake and Manthal Buddha Rock.', 'Shigar Fort and a slow lunch.', 'Katpana cold desert at sunset.', 'Morning at leisure, then departure.'], STAY],
  ['demo-deosai-day-trip', 'Deosai Plains Jeep Day', 'skardu', 0.4, 14500, 'Moderate', 8, 'destinations/skardu-placeholder.jpg', [2, 4, 6], 'High plains, wildflowers and Sheosar Lake.', ['Leave Skardu by jeep, stop at the plains for wildlife watching, picnic at Sheosar Lake and return by evening.'], ['Jeep and driver', 'Picnic lunch', 'Local guide']],
  ['demo-fairy-meadows-trek', 'Fairy Meadows and Nanga Parbat Trek', 'fairy-meadows', 4, 59000, 'Challenging', 10, 'hiking.jpg', [4, 5], 'Camp facing Nanga Parbat and walk to Beyal Camp.', ['Raikot Bridge, jeep track and walk to the meadow.', 'Beyal Camp and the glacier viewpoint.', 'Rest day with forest walks.', 'Walk down and return to Raikot Bridge.'], ['Tented camp', 'All meals on trek', 'Mountain guide', 'Jeep transfer']],
  ['demo-naran-saif-ul-malook', 'Naran and Saif ul Malook Escape', 'naran', 3, 38000, 'Easy', 14, 'kayak.jpg', [5], 'Lake Saif ul Malook, Lulusar and Babusar Pass.', ['Drive through the Kaghan Valley to Naran.', 'Jeep to Lake Saif ul Malook and an evening by the river.', 'Lulusar Lake and Babusar Pass, then return.'], STAY],
  ['demo-kunhar-river-day', 'Kunhar River Rafting Day', 'naran', 0.2, 9500, 'Moderate', 8, 'kayak.jpg', [0, 3, 6], 'A guided half day on the Kunhar River.', ['Safety briefing, guided rafting on a gentle stretch, then tea on the bank.'], ['Safety equipment', 'River guide', 'Tea and snacks']],
  ['demo-swat-heritage-tour', 'Swat Heritage and Kalam Tour', 'swat', 4, 46000, 'Easy', 12, 'sunset-hike.jpg', [4, 5], 'Gandhara sites, Malam Jabba and Kalam forests.', ['Swat Museum and Butkara stupa.', 'Malam Jabba ridge walk.', 'Drive to Kalam and Ushu Forest.', 'Bahrain bazaar and return.'], STAY],
  ['demo-kalam-forest-walk', 'Ushu Forest Guided Walk', 'swat', 0.2, 6500, 'Easy', 10, 'hiking.jpg', [0, 2, 4, 6], 'A gentle walk under old deodar trees.', ['Meet in Kalam, walk the forest trail with a local guide and finish with tea.'], ['Local guide', 'Tea']],
  ['demo-neelum-valley-tour', 'Neelum Valley and Sharda Tour', 'neelum-valley', 4, 49000, 'Moderate', 12, 'hiking.jpg', [5], 'Keran, Sharda and Arang Kel.', ['Muzaffarabad to Keran along the river.', 'Sharda ruins and riverside evening.', 'Kel and the walk up to Arang Kel.', 'Return by Kutton waterfall.'], STAY],
  ['demo-ratti-gali-trek', 'Ratti Gali Lake Trek', 'neelum-valley', 2, 27000, 'Challenging', 8, 'hiking.jpg', [5, 6], 'An alpine lake reached by jeep and foot.', ['Jeep from Dowarian and walk to base camp.', 'Sunrise at the lake, then descent.'], ['Tented camp', 'Meals', 'Mountain guide']],
  ['demo-murree-pine-weekend', 'Murree Pine Forest Weekend', 'murree', 2, 21000, 'Easy', 16, 'sunset-hike.jpg', [5, 6], 'Forest paths, ridge views and warm evenings.', ['Drive from Islamabad and a sunset walk.', 'Pipeline track, Nathia Gali viewpoint and return.'], STAY],
  ['demo-ubud-rice-terrace-retreat', 'Ubud Rice Terrace Retreat', 'ubud-bali', 5, 185000, 'Easy', 10, 'bali-ubud.jpg', [1, 6], 'Yoga, rice terraces and temple mornings.', ['Arrive in Ubud and settle in.', 'Tegallalang rice terraces and lunch.', 'Morning yoga and a cooking class.', 'Tirta Empul temple and spa afternoon.', 'Free morning, then departure.'], ['Boutique stay', 'Breakfast', 'Yoga sessions', 'Airport transfer']],
  ['demo-amalfi-coastal-walks', 'Amalfi Coastal Walks', 'amalfi-coast', 5, 310000, 'Moderate', 10, 'amalfi-coast.jpg', [6], 'The Path of the Gods and lemon terraces.', ['Arrive in Amalfi.', 'Path of the Gods to Nocelle.', 'Ravello gardens.', 'Lemon farm and a cooking evening.', 'Departure.'], ['Hotel', 'Breakfast', 'Walking guide']],
  ['demo-rome-on-foot', 'Rome on Foot', 'rome', 3, 195000, 'Easy', 12, 'home/rome.jpg', [2, 5], 'Ancient Rome, Trastevere and quiet corners.', ['Colosseum and Forum with a guide.', 'Pantheon, piazzas and a Trastevere dinner.', 'Borghese Gardens and departure.'], ['Hotel', 'Breakfast', 'City guide', 'Entry tickets']],
  ['demo-swiss-alpine-rail', 'Swiss Alpine Rail Journey', 'switzerland', 6, 420000, 'Easy', 10, 'home/destinations/switzerland.jpg', [1], 'Lakes and peaks linked by mountain railway.', ['Arrive in Interlaken.', 'Lauterbrunnen and its waterfalls.', 'Mountain railway to a high viewpoint.', 'Lake Brienz by boat.', 'Easy ridge walk at Schynige Platte.', 'Departure.'], ['Hotel', 'Breakfast', 'Rail travel', 'Tour leader']],
  ['demo-kyoto-garden-week', 'Kyoto Temples and Gardens', 'japan', 6, 385000, 'Easy', 10, 'home/japan.jpg', [3], 'Temple gardens, tea and seasonal cooking.', ['Arrive in Kyoto.', 'Fushimi Inari early in the morning.', 'Arashiyama and a garden lunch.', 'Tea ceremony and Gion walk.', 'Day trip to Nara.', 'Departure.'], ['Hotel', 'Breakfast', 'Local guide', 'Rail pass for the tour']],
  ['demo-hunza-cooking-morning', 'Hunza Home Cooking Morning', 'hunza-valley', 0.15, 5200, 'Not applicable', 8, 'cooking-class.jpg', [0, 1, 3, 5], 'Cook apricot soup and chapshuro with a local family.', ['Shop in the bazaar, cook two Hunza dishes and eat together.'], ['Ingredients', 'Lunch', 'Recipe card']],
];

export const CUSTOMERS = [
  ['ayesha', 'Ayesha Demo', ['Photography', 'Nature'], ['Halal']],
  ['bilal', 'Bilal Demo', ['Hiking', 'Adventure'], []],
  ['fatima', 'Fatima Demo', ['Heritage', 'Food'], ['Halal', 'Vegetarian']],
  ['hamza', 'Hamza Demo', ['Adventure', 'Nature'], []],
  ['mariam', 'Mariam Demo', ['Wellness', 'Slow travel'], ['Vegetarian']],
  ['omar', 'Omar Demo', ['Cities', 'Food'], ['Halal']],
  ['zainab', 'Zainab Demo', ['Culture', 'Photography'], []],
  ['danish', 'Danish Demo', ['Hiking', 'Wildlife'], ['Halal']],
  ['hina', 'Hina Demo', ['Wellness', 'Food'], []],
  ['usman', 'Usman Demo', ['Road trips', 'Nature'], []],
];

export const PLACES = [
  ['Baltit Fort', 'attraction', 'hunza-valley', 36.3262, 74.6697, 'hunza-valley.jpg', 'A restored hilltop fort above Karimabad with wide valley views.'],
  ['Attabad Lake', 'attraction', 'hunza-valley', 36.3372, 74.8683, 'kayak.jpg', 'A bright blue lake on the Karakoram Highway, popular for boat rides.'],
  ['Upper Kachura Lake', 'attraction', 'skardu', 35.4442, 75.4481, 'destinations/skardu-placeholder.jpg', 'A quiet, clear lake a short walk from the road.'],
  ['Katpana Cold Desert', 'attraction', 'skardu', 35.3117, 75.5932, 'destinations/skardu-placeholder.jpg', 'High-altitude dunes just outside Skardu, best at sunset.'],
  ['Beyal Camp Trail', 'hiking', 'fairy-meadows', 35.3702, 74.5836, 'hiking.jpg', 'A forest walk from Fairy Meadows towards Nanga Parbat viewpoints.'],
  ['Lake Saif ul Malook', 'attraction', 'naran', 34.8769, 73.6939, 'kayak.jpg', 'An alpine lake above Naran, reached by jeep in summer.'],
  ['Ushu Forest', 'park', 'swat', 35.5326, 72.6427, 'sunset-hike.jpg', 'Tall deodar trees along the river near Kalam.'],
  ['Arang Kel', 'hiking', 'neelum-valley', 34.8052, 74.3489, 'hiking.jpg', 'A hilltop meadow village reached on foot from Kel.'],
  ['Pindi Point', 'attraction', 'murree', 33.8984, 73.3796, 'sunset-hike.jpg', 'A ridge viewpoint at the edge of Murree.'],
];

// customer, tour, days from now (negative = past), guests, status, part of a trip
export const BOOKINGS = [
  ['ayesha', 'demo-hunza-blossom-tour', 24, 2, 'confirmed', true],
  ['ayesha', 'demo-hunza-cooking-morning', 25, 2, 'pending', true],
  ['ayesha', 'demo-murree-pine-weekend', -60, 2, 'completed'],
  ['bilal', 'demo-fairy-meadows-trek', 40, 1, 'confirmed', true],
  ['bilal', 'demo-ratti-gali-trek', -45, 1, 'completed'],
  ['bilal', 'demo-deosai-day-trip', 90, 1, 'cancelled'],
  ['fatima', 'demo-swat-heritage-tour', 30, 3, 'confirmed', true],
  ['fatima', 'demo-kalam-forest-walk', 32, 3, 'pending', true],
  ['fatima', 'demo-hunza-cooking-morning', -80, 2, 'completed'],
  ['hamza', 'demo-skardu-lakes-tour', 55, 2, 'pending', true],
  ['hamza', 'demo-kunhar-river-day', -35, 4, 'completed'],
  ['mariam', 'demo-ubud-rice-terrace-retreat', 70, 1, 'confirmed', true],
  ['mariam', 'demo-swat-heritage-tour', -95, 2, 'completed'],
  ['omar', 'demo-rome-on-foot', 62, 2, 'pending'],
  ['omar', 'demo-naran-saif-ul-malook', 48, 4, 'cancelled'],
  ['zainab', 'demo-kyoto-garden-week', 100, 1, 'confirmed'],
  ['zainab', 'demo-neelum-valley-tour', -50, 2, 'completed'],
  ['danish', 'demo-ratti-gali-trek', 36, 2, 'confirmed'],
  ['danish', 'demo-fairy-meadows-trek', -110, 2, 'completed'],
  ['hina', 'demo-amalfi-coastal-walks', 85, 2, 'cancelled'],
  ['usman', 'demo-swiss-alpine-rail', 120, 2, 'pending'],
  ['usman', 'demo-naran-saif-ul-malook', -40, 5, 'completed'],
];

export const REVIEWS = [
  ['ayesha', 'demo-murree-pine-weekend', 4, 'An easy weekend', 'Short drive, quiet paths and a warm room at the end of the day. Saturday evening was busy.'],
  ['bilal', 'demo-ratti-gali-trek', 5, 'Worth every step', 'The jeep ride is rough but the lake at sunrise is unforgettable. Bring warm layers.'],
  ['fatima', 'demo-hunza-cooking-morning', 5, 'Felt like family', 'We cooked, laughed and ate far too much. The apricot soup recipe is now a favourite at home.'],
  ['hamza', 'demo-kunhar-river-day', 4, 'Fun and well run', 'Clear safety briefing and a patient guide. The water is cold, as promised.'],
  ['mariam', 'demo-swat-heritage-tour', 5, 'History and forests', 'A good balance of museum, stupa and time outdoors. Our guide knew every stop.'],
  ['zainab', 'demo-neelum-valley-tour', 4, 'Beautiful, long drives', 'Arang Kel was the highlight. Expect several hours on the road each day.'],
  ['danish', 'demo-fairy-meadows-trek', 5, 'Best view of my life', 'Waking up opposite Nanga Parbat is hard to describe. Food at camp was simple and good.'],
  ['usman', 'demo-naran-saif-ul-malook', 4, 'Great with friends', 'Five of us went and everything ran on time. Go early to the lake before the crowds.'],
  ['usman', 'demo-kunhar-river-day', 3, 'Short but enjoyable', 'I would have liked more time on the water, but the team was friendly.'],
  ['hina', 'demo-murree-pine-weekend', 4, 'Restful', 'Simple, calm and close to Islamabad. The ridge walk was lovely.'],
  ['omar', 'demo-hunza-cooking-morning', 5, 'A real kitchen', 'No show for tourists, just good food and good company.'],
  ['mariam', 'demo-kalam-forest-walk', 5, 'So peaceful', 'Tall trees, river sounds and an unhurried guide.'],
  ['bilal', 'demo-deosai-day-trip', 4, 'Huge skies', 'A long day in a jeep, but the plains are like nowhere else.'],
  ['hina', 'demo-hunza-blossom-tour', 5, 'Spring in Hunza', 'The orchards were in full blossom. The pace left time to simply sit and look.'],
  ['danish', 'demo-skardu-lakes-tour', 4, 'Lakes and dunes', 'Katpana at sunset was my favourite. The hotel was basic but clean.'],
  ['ayesha', 'demo-neelum-valley-tour', 4, 'Green and quiet', 'Lovely villages and kind hosts. Phone signal is limited, which was a bonus.'],
  ['zainab', 'demo-swat-heritage-tour', 4, 'Thoughtful itinerary', 'Good stops and plenty of photo time.'],
  ['omar', 'demo-naran-saif-ul-malook', 3, 'Pretty but crowded', 'The lake is stunning. Peak season is busy, so choose a weekday if you can.'],
];
