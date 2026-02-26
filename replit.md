# 运动支持系统 (Exercise Support Platform)

## Overview
A highly personalized exercise support platform in Chinese featuring a multi-dimensional diagnostic wizard, 260+ structured exercises, smart workout generation, social features, and automatic daily summaries.

## Architecture
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **State**: Zustand (workout store), TanStack Query (server state)
- **Routing**: wouter

## Key Features
1. **Diagnostic Wizard** (`client/src/pages/Wizard.tsx`) - Multi-step selection: goal → sub-goal → diagnosis → context → duration
2. **Exercise Database** (`server/seedData.ts`) - 113+ structured exercises across 8 categories (strength, cardio, stretch, yoga, rehab, sport-specific)
3. **Smart Selection** (`server/routes.ts`) - Body region diversity algorithm ensuring lower_body, upper_body, core, full_body coverage
4. **Workout Session** (`client/src/pages/WorkoutSession.tsx`) - Exercise display with reroll, metadata tags, progress tracking
5. **Social** (`client/src/pages/Social.tsx`) - Feed with like, muscle group display, leaderboard
6. **Plan** (`client/src/pages/Plan.tsx`) - Daily summary, type distribution bars, muscle group audit

## Data Model (`shared/schema.ts`)
- `users` - id, username, feedbackMode, currentStreak, lastWorkoutAt
- `exercises` - id, name, category, subtype, bodyRegion, difficulty, equipment, goalTags, contextTags, primaryMuscles, secondaryMuscles, benefits, lifeConnection, baseSets, baseReps, durationTypeTag
- `workoutHistory` - userId, goalTag, contextTag, durationMinutes, musclesTrained[], exerciseNames[], trainingTypes[]
- `socialPosts` - userId, content, workoutStats (JSON with duration, exercises, muscleGroups), likes
- `socialComments`, `friendships`

## Exercise Categories
- strength (anaerobic) - lower_body, upper_body, core
- cardio (aerobic/HIIT) - lower_body, full_body, upper_body
- stretch (static/dynamic) - all regions
- yoga (static/dynamic) - all regions
- rehab (occupational rehab) - all regions
- sport (sport-specific) - all regions

## API Routes
- POST `/api/workouts/generate` - Smart exercise selection with body region diversity
- POST `/api/workouts/complete` - Log workout with muscle/type/exercise metadata
- POST `/api/workouts/reroll` - Replace exercise excluding already selected IDs
- GET `/api/daily-summary` - Today's session count, minutes, muscle groups, type distribution
- GET/POST `/api/social/posts` - Social feed
- POST `/api/social/posts/:id/like` - Like a post
- GET `/api/social/leaderboard` - Top 50 by streak

## Running
`npm run dev` starts Express + Vite on port 5000
