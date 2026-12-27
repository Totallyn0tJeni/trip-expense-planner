# Trip Expense Planner

A travel planner that takes you from "where should I go?" to "how much have we spent?" in one place.

Tell it where you are flying from, your dates, how many people are going, your total budget, your travel style and what you like doing. It then:

1. **Suggests destinations** from 26 cities around the world, ranked by how well each one matches your interests, fits your budget and suits the time of year. Every suggestion shows an estimated total cost, the cost per person and a breakdown by category.
2. **Builds a day-by-day itinerary** for the place you pick, with a morning, afternoon and evening plan for each day. Plans that match your interests come first. You can rename, re-price, reorder, delete or add plans, and the total for activities updates as you go.
3. **Shows flight options** from your home city, with prices, travel times, stops and connecting cities, and one-click links to Google Flights, Kayak and Skyscanner with your route and dates already filled in.
4. **Tracks the budget and your spending.** Planned amounts per category (flights, places to stay, food and drinks, getting around, activities and tours, shopping and extras), an expense log in any of 17 currencies converted to Canadian dollars, progress bars that warn you when a category runs over, and a "who owes whom" split for group trips.

You can keep several trips at once, rename them, delete them, or download one as a file. Everything is saved in your own browser, so nothing is sent to a server.

## About the flight prices

No free flight-price service works without signing up for a key, so **the flights in the app are realistic samples, not live fares.** They are worked out from the distance between the two cities, the season and your travel style, and the same search always shows the same options. Each one is clearly marked "Sample". Use the Google Flights, Kayak or Skyscanner buttons on the Flights page to see real prices for the same route and dates.

Hotel, food, transport and activity costs are also estimates for planning, based on typical mid-range prices in each city and scaled for budget or luxury travel.

## About exchange rates

When you log an expense in another currency, the app converts it to Canadian dollars using that day's rates from [Frankfurter](https://frankfurter.dev), a free service that publishes the European Central Bank's reference rates and needs no key. Rates are saved for a day. If the service cannot be reached, or does not cover a currency (such as the Moroccan dirham or the Peruvian sol), the app uses rough built-in rates and says so.

## Run it on your computer

You need [Node.js](https://nodejs.org) version 18 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

Other commands:

```bash
npm run build     # makes a ready-to-host version in the dist folder
npm run preview   # serves that built version locally
npm test          # runs the tests for the planning logic
```

## How it is built

- **React 18 and Vite**, with no other libraries. Styling is plain cascading style sheets.
- `src/data/destinations.js` holds the 26 destinations: their activities, typical daily costs, best months to visit and local currency. Add a city by copying one entry.
- `src/data/cities.js` holds the departure cities, interests and travel styles.
- `src/lib/planner.js` holds all of the planning logic as plain functions, separate from the screens: cost estimates, destination ranking, itinerary building, sample flights, flight search links, budget totals and the group split.
- `src/lib/rates.js` loads exchange rates; `src/lib/storage.js` saves trips in the browser.
- `src/components/` holds one screen for each step: plan, destinations, itinerary, flights and budget.
- `tests/planner.test.js` checks the planning logic with Node's built-in test runner.

### How destinations are ranked

Each destination gets a match score out of 100:

- 45 percent for how many of your chosen interests it covers
- 35 percent for how its estimated total compares with your budget
- 20 percent for whether your travel month is one of its best months

### How costs are estimated

- **Flights:** a round-trip fare per person based on distance, higher in peak months (June, July, August and December) and for luxury travel.
- **Places to stay:** one room for every two travellers, for every night.
- **Food and getting around:** per person, per day.
- **Activities and tours:** the total of the generated itinerary, so the destination card and the itinerary page always agree.
- **Shopping and extras:** an 8 percent cushion on top.

## Ideas for next steps

- Connect a real flight-price service once you have a key
- Show a map of each day's plans
- Weather for the travel dates
- Share a trip with friends so everyone can log expenses

---

Built by Jenisha Patel.
