# Rare Bird Alerts store disclosure draft

These are working notes for the current web app, not submitted store declarations.
Review the final packaged app, hosting, and each provider's data practices before
answering store questionnaires. Do not assume that a network request necessarily
meets either store's definition of collection or sharing.

## Current data flows

- The eBird API receives the user's API key and selected region when observations
  are requested, and map-click coordinates when nearby hotspots are requested.
- iNaturalist receives species-name searches; returned image hosts receive image
  requests. The map tile server receives requested tile coordinates. These
  providers can receive IP addresses and other normal request metadata.
- The app loads styles or fonts from unpkg, Cloudflare cdnjs, and Google Fonts,
  and may request a placeholder from via.placeholder.com.
- The eBird key stays in page memory by default. If the user opts in, it is saved
  in browser local storage. The selected region and map theme are also stored
  locally. The saved key can be removed in the app; clearing site data removes
  locally stored preferences.
- The current web app does not request device GPS permission. A selected map
  point or map view is not necessarily the device's location.

## Before submission

- Add a privacy contact or inquiry mechanism to the privacy policy. Google Play
  requires one. Publish the completed policy at a public URL and make it
  accessible within the app and from the store listing.
- Complete Google Play Data safety and Apple App Privacy answers using the
  stores' definitions, provider retention and use, and the final app's actual
  permissions, SDKs, hosting, and network behavior.
- Confirm which data types and purposes apply, whether any data is linked to a
  user or used for tracking, and whether data is encrypted in transit.
- Update the policy and answers if the tile provider or app packaging changes.

Sources: [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311),
[Google Play Data safety](https://support.google.com/googleplay/android-developer/answer/10787469),
[Apple App Privacy details](https://developer.apple.com/app-store/app-privacy-details/).
