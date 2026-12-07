# Cut tracker

Personal calorie-deficit dashboard. Plain HTML/JS + Chart.js, reads a published Google Sheet. No backend, no API keys.

## Run it locally
1. In Google Sheets: **File > Share > Publish to web**. Choose **Entire document** and **Web page**, click **Publish**, then copy the link.
   (Each tab is read as CSV automatically.)
2. From the link `https://docs.google.com/spreadsheets/d/e/2PACX-XXXX/pub?...` copy the `2PACX-XXXX` part into `PUBLISH_ID` in `config.js`.
3. In a terminal in this folder: `npx serve -l 5500`, then open http://localhost:5500
4. No sheet yet? Try fake data at http://localhost:5500/?sample

## Rules (all editable in `config.js`)
- Deficit = Total Calories burned - calories eaten.
- Under 1300 kcal eaten = assumed maintenance, deficit 0 (tagged in the UI).
- Several Activity rows for a day: the highest Total Calories is used.
- Weight/body fat: Renpho rows only, daily average. Blank body fat is skipped.
- Days missing from either tab are skipped. Today is excluded until it ends.
