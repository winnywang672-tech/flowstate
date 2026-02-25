## Packages
framer-motion | Smooth page transitions and micro-interactions for the wizard and workout session
date-fns | Formatting workout history timestamps
zustand | Lightweight global state management for the workout session data

## Notes
- `lucide-react` is already installed and will be used heavily for minimal, clean iconography instead of stock images.
- Using a stark, minimalist editorial design with `Outfit` (display) and `DM Sans` (body) fonts.
- Zustand is used to pass the generated workout plan from the Wizard to the Workout Session page without relying on complex URL state or re-triggering the POST generation endpoint.
- Hardcoded `USER_ID = 1` for MVP API requests as auth is out of scope.
