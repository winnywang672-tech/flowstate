# 运动操作系统 (Exercise Operating System)

## Overview
A comprehensive "运动OS" featuring intelligent scoring-based exercise selection, time-driven workout assembly, 3-tier intensity system (R1/R2/R3), 6-layer exercise information display, workout history detail pages, related exercise recommendations, and daily body knowledge.

## Architecture
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **State**: Zustand (workout store), TanStack Query (server state)
- **Routing**: wouter

## Key Features
1. **Diagnostic Wizard** (`client/src/pages/Wizard.tsx`) - Multi-step: goal → sub-goal → diagnosis → context → intensity (R1/R2/R3) → duration → preview
2. **Scoring Algorithm** (`server/routes.ts`) - Weighted scoring: goal 40% + context 20% + weak chain 20% + difficulty 10% + recency 10%
3. **Time-Driven Assembly** - Duration maps to exercise count (5min=2, 10=3, 15=4, 20=5, 30=6, 45=8, 60=10) with time budget enforcement
4. **Intensity System** - R1 (light/recovery), R2 (standard), R3 (intense) affecting sets multiplier, reps multiplier, rest time, category weighting
5. **6-Layer Exercise Info** (`WorkoutSession.tsx`) - Structure/Muscles, Intensity/Load, Physiology, Life Connection, Related Exercises, Training Overview
6. **Workout Preview** - Shows plan structure before starting with regenerate option
7. **History Detail** (`client/src/pages/WorkoutDetail.tsx`) - Full workout replay with muscle distribution chart, exercise details
8. **Related Exercises** - API finds similar exercises by bodyRegion, muscles, movement pattern
9. **Daily Body Knowledge** - Rotating muscle knowledge cards on homepage
10. **Exercise Database** (`server/seedData.ts`) - 113+ exercises with auto-derived intensityScore, movementPattern, fatigueImpact

## Data Model (`shared/schema.ts`)
- `users` - id, username, feedbackMode, currentStreak, lastWorkoutAt, recentExerciseIds[], recentBodyRegions[]
- `exercises` - id, name, category, subtype, bodyRegion, difficulty, equipment, intensityScore (1-10), movementPattern (push/pull/squat/hinge/rotate/stabilize/gait), fatigueImpact (1-5), goalTags[], contextTags[], primaryMuscles, secondaryMuscles, benefits, lifeConnection, baseSets, baseReps, durationTypeTag
- `workoutHistory` - userId, goalTag, contextTag, durationMinutes, intensityLevel, totalSets, musclesTrained[], exerciseNames[], trainingTypes[], exerciseData[] (full exercise snapshots)
- `socialPosts` - userId, content, workoutStats, likes, visibility
- `socialComments`, `friendships`
- `WorkoutExercise` type extends Exercise with: sets, reps, estimatedSeconds, score

## Exercise Categories
- strength (anaerobic) - lower_body, upper_body, core
- cardio (aerobic/HIIT) - lower_body, full_body, upper_body
- stretch (static/dynamic) - all regions
- yoga (static/dynamic) - all regions
- rehab (occupational rehab) - all regions
- sport (sport-specific) - all regions

## API Routes
- POST `/api/workouts/generate` - Scoring-based selection with intensityMode, time-driven assembly
- POST `/api/workouts/complete` - Log workout with full exerciseData snapshot, updates recentExerciseIds/recentBodyRegions
- POST `/api/workouts/reroll` - Replace exercise with intensity-aware selection
- GET `/api/workouts/:id` - Workout detail with muscle distribution
- GET `/api/exercises/:id/related` - Related exercises by similarity score
- GET `/api/daily-summary` - Today's stats
- GET `/api/daily-muscle-map` - Today's activated muscle regions
- GET `/api/muscle-knowledge` - Daily rotating muscle knowledge
- GET/POST `/api/social/posts`, POST `/api/social/posts/:id/like`
- GET `/api/social/leaderboard`

## Frontend Pages
- `/` - Dashboard with stats, quick-start times, muscle knowledge, clickable history
- `/wizard` - 7-step wizard (goal → sub-goal → diagnosis → context → intensity → duration → preview)
- `/session` - 6-layer exercise display with intensity bar, related exercises, training overview
- `/complete` - Completion celebration
- `/history/:id` - Workout detail page with muscle distribution chart
- `/plan` - Daily plan with type distribution, muscle audit, clickable history
- `/social` - Social feed with leaderboard
- `/settings` - User preferences

## Running
`npm run dev` starts Express + Vite on port 5000
