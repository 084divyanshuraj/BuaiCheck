# BuaiCheck: is your seed and field ready for sowing?

## Problem
A Bihar farmer often sows without knowing if the seed will sprout or if the field is ready. Mistakes show up late and cost seed, money and time.

## Stage of crop cycle
Before sowing: seed and field check.

## Flow
1. Field details (tap cards): crop (Rice, Wheat, Maize), previous crop, rain this season (Less / Normal / Too much), soil now (Dry / Moist / Waterlogged)
2. Seed test: steps for putting 100 seeds in a wet cloth, and the date to count
3. Count: take a photo (Gemini marks each seed sprouted or not, user taps to correct, add or remove) or enter the numbers by hand
4. Sowing Card: status, every reason, "What to do now" list, planned seed kg, adjusted kg and extra kg
5. Share by SMS or share sheet
6. Seed Passport: offline QR with crop, brand, lot number, test date, sprouted/total, status and "Farmer's own test, not a lab certificate"

## Rules (pure functions, work offline)
- germination % = sprouted / total x 100
- Standard: Wheat 85, Rice 80, Maize (hybrid) 90
- At or above standard: seed OK
- 60 up to standard: increase seed. adjusted kg = planned kg x standard / germination
- Below 60: do not sow this seed (demo rule); show no adjusted kg
- Soil Dry or Waterlogged: field not ready
- Status priority: "Do Not Sow This Seed" > "Hold and Fix Field" > "Increase Seed Rate" > "Sow Normally"
- Rain Too much: check drainage. Rain Less: plan irrigation
- Same crop as last time: check old residue for pests and disease

## Offline
Everything works offline after first load except the AI photo count. Photos wait in a queue (Waiting / Sending / Done / Failed + Retry).

## Safety
No fertiliser or pesticide doses. No yield promises. Soil and rain are as reported by the farmer. AI count is an estimate.

## Skip
Login, database server, weather API, chat screen, prices, fertiliser history, other languages.

## Demo
Airplane mode: "Load sample" (labelled sample data), Sowing Card, Passport QR. Reconnect: count seeds from a photo.
