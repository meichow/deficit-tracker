// config.js - the settings you may want to change. Nothing here is secret.
// (A "publish to web" link is not a password, it only lets people read the sheet if they know the link.)
window.CONFIG = {
  // Calories eaten below this = "incomplete logging". That day counts as eaten-at-maintenance, so deficit = 0.
  MIN_LOGGED_KCAL: 1300,

  // First day of the cut. Earlier days are ignored.
  START_DATE: '2026-11-17',

  // Weigh-ins from sources containing this text are used (Renpho). Others (Fitbit) are ignored.
  WEIGHT_SOURCE: 'renpho',

  // Rolling average window for weight, in days.
  ROLLING_DAYS: 7,

  // Paste the code from your "Publish to web" link here (the long part after /d/e/ and before /pub).
  // Example link: https://docs.google.com/spreadsheets/d/e/2PACX-1vABC.../pub?output=csv
  //                                                   this part ^^^^^^^^^^^^^^
  PUBLISH_ID: '2PACX-1vRnQYwgJZuoz3DrUlhbqnjoW-QZ19uzl3mHpCw_mCk7Eyck5r0LuX74OOrl_OUocrNnZwFe8BluydJH',

  // Tab ids (the gid= number in the sheet's address bar). Already filled in for your sheet.
  GIDS: { nutrition: 856013986, activity: 88276639, body: 416875089, lifts: 222712967 },

  // Machines shown in the Lifts section (the dropdown in the sheet's Lifts tab uses the same names).
  MACHINES: ['Leg press', 'Leg curl', 'Leg extension', 'Ab machine', 'Shoulder press', 'Chest press',
             'Diverging seated row', 'Lat pulldown', 'Rear delts', 'Lateral raises', 'Hip thrust']
};
