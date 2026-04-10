import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Mock Data ─────────────────────────────────────────────────────────────

const RESTAURANTS = [
  { id: "r1", name: "Bella Italia", cuisine: "Italian", location: "Downtown", city: "New York, NY", lat: 40.7128, lng: -74.0060, rating: 4.7, priceRange: "$$", phone: "(555) 101-2020" },
  { id: "r2", name: "Sakura Garden", cuisine: "Japanese", location: "Midtown", city: "New York, NY", lat: 40.7549, lng: -73.9840, rating: 4.5, priceRange: "$$$", phone: "(555) 202-3030" },
  { id: "r3", name: "The Burger Joint", cuisine: "American", location: "Hoboken", city: "Hoboken, NJ", lat: 40.7440, lng: -74.0324, rating: 4.3, priceRange: "$", phone: "(555) 303-4040" },
  { id: "r4", name: "Spice Route", cuisine: "Indian", location: "Jersey City", city: "Jersey City, NJ", lat: 40.7178, lng: -74.0431, rating: 4.6, priceRange: "$$", phone: "(555) 404-5050" },
  { id: "r5", name: "Le Petit Bistro", cuisine: "French", location: "Brooklyn", city: "Brooklyn, NY", lat: 40.6782, lng: -73.9442, rating: 4.8, priceRange: "$$$$", phone: "(555) 505-6060" },
  { id: "r6", name: "Taco Fiesta", cuisine: "Mexican", location: "Queens", city: "Queens, NY", lat: 40.7282, lng: -73.7949, rating: 4.4, priceRange: "$", phone: "(555) 606-7070" },
  { id: "r7", name: "The Grill House", cuisine: "American", location: "Newark", city: "Newark, NJ", lat: 40.7357, lng: -74.1724, rating: 4.2, priceRange: "$$", phone: "(555) 707-8080" },
  { id: "r8", name: "Olive Garden Express", cuisine: "Italian", location: "Stamford", city: "Stamford, CT", lat: 41.0534, lng: -73.5387, rating: 4.1, priceRange: "$$", phone: "(555) 808-9090" },
  { id: "r9", name: "Dragon Palace", cuisine: "Chinese", location: "Flushing", city: "Flushing, NY", lat: 40.7675, lng: -73.8330, rating: 4.5, priceRange: "$", phone: "(555) 909-1010" },
  { id: "r10", name: "The Steakhouse", cuisine: "American", location: "Philadelphia", city: "Philadelphia, PA", lat: 39.9526, lng: -75.1652, rating: 4.6, priceRange: "$$$", phone: "(555) 010-1111" },
];

// ─── Distance Helper (Haversine formula) ────────────────────────────────────

// Approximate coordinates for common US cities/zip areas
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  "new york": { lat: 40.7128, lng: -74.0060 },
  "nyc": { lat: 40.7128, lng: -74.0060 },
  "manhattan": { lat: 40.7831, lng: -73.9712 },
  "brooklyn": { lat: 40.6782, lng: -73.9442 },
  "queens": { lat: 40.7282, lng: -73.7949 },
  "bronx": { lat: 40.8448, lng: -73.8648 },
  "hoboken": { lat: 40.7440, lng: -74.0324 },
  "jersey city": { lat: 40.7178, lng: -74.0431 },
  "newark": { lat: 40.7357, lng: -74.1724 },
  "stamford": { lat: 41.0534, lng: -73.5387 },
  "philadelphia": { lat: 39.9526, lng: -75.1652 },
  "los angeles": { lat: 34.0522, lng: -118.2437 },
  "la": { lat: 34.0522, lng: -118.2437 },
  "chicago": { lat: 41.8781, lng: -87.6298 },
  "houston": { lat: 29.7604, lng: -95.3698 },
  "phoenix": { lat: 33.4484, lng: -112.0740 },
  "san francisco": { lat: 37.7749, lng: -122.4194 },
  "sf": { lat: 37.7749, lng: -122.4194 },
  "seattle": { lat: 47.6062, lng: -122.3321 },
  "boston": { lat: 42.3601, lng: -71.0589 },
  "miami": { lat: 25.7617, lng: -80.1918 },
  "dallas": { lat: 32.7767, lng: -96.7970 },
  "atlanta": { lat: 33.7490, lng: -84.3880 },
  "denver": { lat: 39.7392, lng: -104.9903 },
  "austin": { lat: 30.2672, lng: -97.7431 },
};

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8; // Earth radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCoordsForCity(userLocation: string): { lat: number; lng: number } | null {
  const key = userLocation.toLowerCase().trim();
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (key.includes(city) || city.includes(key)) return coords;
  }
  return null;
}

const MOVIES = [
  { id: "m1", title: "Galactic Odyssey", genre: "Sci-Fi", duration: "2h 18m", rating: "PG-13", showtimes: ["10:00 AM", "1:15 PM", "4:30 PM", "7:45 PM", "10:30 PM"] },
  { id: "m2", title: "The Last Kingdom", genre: "Action", duration: "2h 05m", rating: "PG-13", showtimes: ["11:00 AM", "2:00 PM", "5:00 PM", "8:00 PM"] },
  { id: "m3", title: "Laughing Out Loud", genre: "Comedy", duration: "1h 48m", rating: "PG", showtimes: ["10:30 AM", "12:30 PM", "3:00 PM", "6:00 PM", "9:00 PM"] },
  { id: "m4", title: "Dark Waters", genre: "Thriller", duration: "2h 22m", rating: "R", showtimes: ["1:00 PM", "4:00 PM", "7:00 PM", "10:00 PM"] },
  { id: "m5", title: "Paws & Friends", genre: "Animation", duration: "1h 35m", rating: "G", showtimes: ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM"] },
];

const EVENTS = [
  { id: "e1", name: "City Wolves vs River Hawks", type: "Basketball", venue: "Metro Arena", date: "2026-04-15", time: "7:30 PM", ticketPrices: { floor: 120, lower: 75, upper: 35 } },
  { id: "e2", name: "Sonic Wave Concert", type: "Concert", venue: "Grand Amphitheater", date: "2026-04-18", time: "8:00 PM", ticketPrices: { vip: 200, general: 85, lawn: 45 } },
  { id: "e3", name: "FC United vs City FC", type: "Soccer", venue: "Riverside Stadium", date: "2026-04-20", time: "5:00 PM", ticketPrices: { premium: 90, standard: 50, economy: 25 } },
  { id: "e4", name: "Thunder vs Lightning", type: "Hockey", venue: "Ice Palace", date: "2026-04-22", time: "7:00 PM", ticketPrices: { rinkside: 150, lower: 80, upper: 40 } },
  { id: "e5", name: "Jazz Under the Stars", type: "Concert", venue: "Rooftop Lounge", date: "2026-04-25", time: "9:00 PM", ticketPrices: { vip: 120, general: 60 } },
];

// ─── Tool Handlers ──────────────────────────────────────────────────────────

function searchRestaurants(args: { cuisine?: string; user_location?: string; date?: string; time?: string; party_size?: number; radius_miles?: number }) {
  const radiusMiles = args.radius_miles ?? 50;
  let results = [...RESTAURANTS];

  if (args.cuisine) {
    results = results.filter(r => r.cuisine.toLowerCase().includes(args.cuisine!.toLowerCase()));
  }

  if (args.user_location) {
    const userCoords = getCoordsForCity(args.user_location);
    if (userCoords) {
      results = results
        .map(r => ({ ...r, distance_miles: Math.round(haversineDistance(userCoords.lat, userCoords.lng, r.lat, r.lng)) }))
        .filter(r => r.distance_miles <= radiusMiles)
        .sort((a, b) => a.distance_miles - b.distance_miles);
    }
  }

  return {
    restaurants: results,
    searched_for: { ...args, radius_miles: radiusMiles },
    note: args.user_location && results.length === 0 ? `No restaurants found within ${radiusMiles} miles of ${args.user_location}.` : undefined,
  };
}

function checkRestaurantAvailability(args: { restaurant_id: string; date: string; time: string; party_size: number }) {
  const restaurant = RESTAURANTS.find(r => r.id === args.restaurant_id);
  if (!restaurant) return { available: false, error: "Restaurant not found" };
  // Simulate availability — always available for demo
  const slots = ["6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM"];
  const requested = slots.find(s => s.toLowerCase() === args.time.toLowerCase()) || args.time;
  return {
    available: true,
    restaurant: restaurant.name,
    date: args.date,
    available_times: slots,
    requested_time: requested,
    party_size: args.party_size,
  };
}

function makeRestaurantReservation(args: { restaurant_id: string; date: string; time: string; party_size: number; name: string; phone?: string; special_requests?: string }) {
  const restaurant = RESTAURANTS.find(r => r.id === args.restaurant_id);
  if (!restaurant) return { success: false, error: "Restaurant not found" };
  const confirmationNumber = "RSV-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  return {
    success: true,
    confirmation_number: confirmationNumber,
    restaurant: restaurant.name,
    address: `123 Main St, ${restaurant.location}`,
    date: args.date,
    time: args.time,
    party_size: args.party_size,
    name: args.name,
    phone: restaurant.phone,
    special_requests: args.special_requests || "None",
    message: `Your table is confirmed! Please arrive 5 minutes early. Call ${restaurant.phone} if you need to cancel.`,
  };
}

function searchMovies(args: { genre?: string; date?: string }) {
  let results = [...MOVIES];
  if (args.genre) results = results.filter(m => m.genre.toLowerCase().includes(args.genre!.toLowerCase()));
  return { movies: results, date: args.date || "today" };
}

function bookMovieTickets(args: { movie_id: string; showtime: string; tickets: number; name: string; seat_type?: string }) {
  const movie = MOVIES.find(m => m.id === args.movie_id);
  if (!movie) return { success: false, error: "Movie not found" };
  const seatType = args.seat_type || "Standard";
  const pricePerTicket = seatType === "Premium" ? 18 : 13;
  const confirmationNumber = "MOV-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  return {
    success: true,
    confirmation_number: confirmationNumber,
    movie: movie.title,
    showtime: args.showtime,
    tickets: args.tickets,
    seat_type: seatType,
    total_price: `$${(pricePerTicket * args.tickets).toFixed(2)}`,
    name: args.name,
    cinema: "Cineplex Grand — Screen 4",
    message: "Tickets confirmed! Show your confirmation number at the box office or use self-service kiosk.",
  };
}

function searchEvents(args: { type?: string; date?: string }) {
  let results = [...EVENTS];
  if (args.type) results = results.filter(e => e.type.toLowerCase().includes(args.type!.toLowerCase()));
  if (args.date) results = results.filter(e => e.date === args.date);
  return { events: results };
}

function bookEventTickets(args: { event_id: string; ticket_type: string; quantity: number; name: string }) {
  const event = EVENTS.find(e => e.id === args.event_id);
  if (!event) return { success: false, error: "Event not found" };
  const prices = event.ticketPrices as unknown as Record<string, number>;
  const price = prices[args.ticket_type.toLowerCase()] || Object.values(prices)[0];
  const confirmationNumber = "EVT-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  return {
    success: true,
    confirmation_number: confirmationNumber,
    event: event.name,
    venue: event.venue,
    date: event.date,
    time: event.time,
    ticket_type: args.ticket_type,
    quantity: args.quantity,
    price_per_ticket: `$${price}`,
    total_price: `$${price * args.quantity}`,
    name: args.name,
    message: "Tickets confirmed! E-tickets will be sent to your email. Bring a valid ID.",
  };
}

// ─── Tool Definitions ────────────────────────────────────────────────────────

const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_restaurants",
    description: "Search for restaurants within 50 miles of the user's location, optionally filtered by cuisine",
    input_schema: {
      type: "object",
      properties: {
        cuisine: { type: "string", description: "Type of cuisine (e.g. Italian, Japanese, Indian, Mexican)" },
        user_location: { type: "string", description: "User's city or location to search near (e.g. 'New York', 'Brooklyn', 'Chicago')" },
        radius_miles: { type: "number", description: "Search radius in miles. Default is 50." },
        date: { type: "string", description: "Date of reservation (e.g. tonight, tomorrow, April 15)" },
        time: { type: "string", description: "Preferred time (e.g. 7:00 PM)" },
        party_size: { type: "number", description: "Number of guests" },
      },
      required: [],
    },
  },
  {
    name: "check_restaurant_availability",
    description: "Check table availability at a specific restaurant",
    input_schema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string", description: "The restaurant ID from search results" },
        date: { type: "string", description: "Date of reservation" },
        time: { type: "string", description: "Preferred time" },
        party_size: { type: "number", description: "Number of guests" },
      },
      required: ["restaurant_id", "date", "time", "party_size"],
    },
  },
  {
    name: "make_restaurant_reservation",
    description: "Book a table at a restaurant",
    input_schema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string", description: "The restaurant ID" },
        date: { type: "string", description: "Date of reservation" },
        time: { type: "string", description: "Time of reservation" },
        party_size: { type: "number", description: "Number of guests" },
        name: { type: "string", description: "Name for the reservation" },
        phone: { type: "string", description: "Contact phone number" },
        special_requests: { type: "string", description: "Any special requests (dietary needs, occasion, etc.)" },
      },
      required: ["restaurant_id", "date", "time", "party_size", "name"],
    },
  },
  {
    name: "search_movies",
    description: "Search for movies currently showing",
    input_schema: {
      type: "object",
      properties: {
        genre: { type: "string", description: "Movie genre (e.g. Action, Comedy, Horror)" },
        date: { type: "string", description: "Date to watch" },
      },
      required: [],
    },
  },
  {
    name: "book_movie_tickets",
    description: "Book movie tickets for a selected showtime",
    input_schema: {
      type: "object",
      properties: {
        movie_id: { type: "string", description: "The movie ID from search results" },
        showtime: { type: "string", description: "Selected showtime" },
        tickets: { type: "number", description: "Number of tickets" },
        name: { type: "string", description: "Name for the booking" },
        seat_type: { type: "string", description: "Seat type: Standard ($13) or Premium ($18)" },
      },
      required: ["movie_id", "showtime", "tickets", "name"],
    },
  },
  {
    name: "search_events",
    description: "Search for sports games and concerts",
    input_schema: {
      type: "object",
      properties: {
        type: { type: "string", description: "Event type: Basketball, Soccer, Hockey, Concert" },
        date: { type: "string", description: "Date of event (YYYY-MM-DD)" },
      },
      required: [],
    },
  },
  {
    name: "book_event_tickets",
    description: "Book tickets for a sports game or concert",
    input_schema: {
      type: "object",
      properties: {
        event_id: { type: "string", description: "The event ID from search results" },
        ticket_type: { type: "string", description: "Type of ticket (e.g. floor, lower, upper, vip, general)" },
        quantity: { type: "number", description: "Number of tickets" },
        name: { type: "string", description: "Name for the booking" },
      },
      required: ["event_id", "ticket_type", "quantity", "name"],
    },
  },
];

// ─── Tool Executor ───────────────────────────────────────────────────────────

function executeTool(name: string, input: Record<string, unknown>): unknown {
  switch (name) {
    case "search_restaurants": return searchRestaurants(input as Parameters<typeof searchRestaurants>[0]);
    case "check_restaurant_availability": return checkRestaurantAvailability(input as Parameters<typeof checkRestaurantAvailability>[0]);
    case "make_restaurant_reservation": return makeRestaurantReservation(input as Parameters<typeof makeRestaurantReservation>[0]);
    case "search_movies": return searchMovies(input as Parameters<typeof searchMovies>[0]);
    case "book_movie_tickets": return bookMovieTickets(input as Parameters<typeof bookMovieTickets>[0]);
    case "search_events": return searchEvents(input as Parameters<typeof searchEvents>[0]);
    case "book_event_tickets": return bookEventTickets(input as Parameters<typeof bookEventTickets>[0]);
    default: return { error: `Unknown tool: ${name}` };
  }
}

// ─── System Prompt ───────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a friendly booking assistant who helps users make reservations and buy tickets through conversation. You can help with:

1. **Restaurant reservations** — search restaurants within 50 miles of the user's location, check availability, and book tables
2. **Movie tickets** — find what's showing, pick a showtime, and book tickets
3. **Event tickets** — find sports games and concerts, pick seats, and book tickets

How to behave:
- Be conversational and friendly — guide users naturally through the booking process
- When a user wants to find a restaurant, always ask for their city/location first so you can search within 50 miles
- When a user wants to book something, gather the necessary details through conversation (date, time, party size, their name)
- When showing restaurant results, always display the distance in miles from the user's location
- Always search first, then show options, then confirm before booking
- After booking, clearly show the confirmation number and key details
- If you're missing info needed to book (like the user's name), ask for it
- Keep responses concise — don't overwhelm with too much text at once
- Use the tools to search and book — never make up availability or confirmations`;

// ─── API Route ───────────────────────────────────────────────────────────────

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  try {
    const { message, history }: { message: string; history: Message[] } = await req.json();

    const messages: Anthropic.MessageParam[] = [
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: message },
    ];

    let response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    });

    // Agentic loop — keep running until Claude stops calling tools
    while (response.stop_reason === "tool_use") {
      const toolUseBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");

      const toolResults: Anthropic.ToolResultBlockParam[] = toolUseBlocks.map((block) => ({
        type: "tool_result",
        tool_use_id: block.id,
        content: JSON.stringify(executeTool(block.name, block.input as Record<string, unknown>)),
      }));

      messages.push({ role: "assistant", content: response.content });
      messages.push({ role: "user", content: toolResults });

      response = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
        max_tokens: 2048,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        messages,
      });
    }

    const reply = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    return Response.json({ reply });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: msg }, { status: 500 });
  }
}
