# 运动操作系统 (Exercise Operating System)

## Overview
A comprehensive "运动OS" featuring intelligent scoring-based exercise selection, fatigue memory algorithm, structured workout assembly (activation→primary→finisher), duplicate suppression, weekly trend analysis, and 3-tier intensity with auto-recovery.

## Architecture
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **State**: Zustand (workout store), TanStack Query (server state)
- **Routing**: wouter

## Key Features
1. **Diagnostic Wizard** (`Wizard.tsx`) - goal → sub-goal → diagnosis → context → intensity (R1/R2/R3) → duration → preview with fatigue warnings
2. **Scoring Algorithm** (`server/routes.ts`) - goal 40% + context 20% + fatigue-weighted region balance 20% + difficulty 10% + recency 10%, plus role matching, category weights, cumulative fatigue adjustment
3. **Fatigue Memory System** - Tracks region fatigue with time-decay, cumulative fatigue from last 3 days, consecutive core day detection, auto-recovery mode (R3→R2, R2→R1 when fatigued)
4. **Exercise Combination Structure** - Structured templates: activation → primary → finisher. Roles derived from category/difficulty/fatigueImpact. Templates scale from 2-exercise (1 activation + 1 primary) to 10-exercise sessions
5. **Duplicate Suppression** - 0.5x penalty for recently used exercises, 0.1x for same-session repeats, reroll also filters recent exercises
6. **Weekly Trend Analysis** - 7-day muscle balance percentages, fatigue level indicator, imbalance detection, smart recommendations (low stretch, unbalanced regions, training frequency)
7. **Intensity System** - R1/R2/R3 with auto-downshift on high cumulative fatigue
8. **6-Layer Exercise Info** - Structure/Muscles, Intensity/Load, Physiology, Life Connection, Related Exercises, Training Overview (with role indicators)
9. **History Detail** (`WorkoutDetail.tsx`) - Muscle distribution chart, exercise breakdown
10. **Exercise Database** (`seedData.ts`) - 113+ exercises with auto-derived intensityScore, movementPattern, fatigueImpact

## Data Model (`shared/schema.ts`)
- `users` - id, username, feedbackMode, currentStreak, lastWorkoutAt, recentExerciseIds[], recentBodyRegions[]
- `exercises` - id, name, category, subtype, bodyRegion, difficulty, equipment, intensityScore (1-10), movementPattern, fatigueImpact (1-5), goalTags[], contextTags[], primaryMuscles, secondaryMuscles, benefits, lifeConnection, baseSets, baseReps, durationTypeTag
- `workoutHistory` - userId, goalTag, contextTag, durationMinutes, intensityLevel, totalSets, musclesTrained[], exerciseNames[], trainingTypes[], exerciseData[]
- `socialPosts`, `socialComments`, `friendships`

## Engine Architecture
- `computeFatigueState()` — analyzes recentBodyRegions (with decay), 3-day cumulative fatigueImpact, consecutive core days → returns regionFatigue map, cumulativeFatigue score, shouldAutoRecover flag
- `deriveExerciseRole()` — maps exercise to activation/primary/finisher based on category, difficulty, fatigueImpact
- `getStructureTemplate()` — returns role sequence for given exercise count (e.g., 4 → [activation, primary, primary, finisher])
- `scoreExercise()` — full scoring with goal/context/fatigue/recency/role/category weights

## API Routes
- POST `/api/workouts/generate` - Returns `{ exercises, fatigueWarning?, adjustedIntensity? }`
- POST `/api/workouts/complete` - Log workout, update recentExerciseIds/recentBodyRegions
- POST `/api/workouts/reroll` - Replace exercise with duplicate-filtered scoring
- GET `/api/workouts/:id` - Workout detail with muscle distribution
- GET `/api/exercises/:id/related` - Related exercises by similarity
- GET `/api/weekly-trend` - 7-day analysis with regionPercentages, fatigueLevel, imbalances, recommendations
- GET `/api/daily-summary`, `/api/daily-muscle-map`, `/api/muscle-knowledge`

## Frontend Pages
- `/` - Dashboard with stats, 7-day trend (muscle balance + fatigue + recommendations), quick-start, knowledge, clickable history
- `/wizard` - 7-step wizard with fatigue warning display, exercise roles in preview
- `/session` - 6-layer display with role badges (激活/主训练/收尾恢复)
- `/history/:id` - Workout detail with muscle distribution chart
- `/plan`, `/social`, `/settings`, `/complete`

## Running
`npm run dev` starts Express + Vite on port 5000
