# Bus Mate AI

## Overview
Bus conductor assistant app that helps manage passengers and cargo, digitize paper manifests, and provide location-based reminders.

## Architecture
- **Frontend**: Expo React Native with file-based routing (expo-router)
- **Backend**: Express.js (minimal, mostly frontend-driven)
- **Storage**: AsyncStorage for local data persistence
- **State**: React Context (RouteProvider) for shared state

## Key Files
- `lib/types.ts` - Data types (RouteItem, DaySummary, FilterType)
- `lib/route-context.tsx` - Main state management context
- `lib/storage.ts` - AsyncStorage persistence layer
- `lib/vietnam-address-data.ts` - Offline Vietnam address database (63 provinces, districts, wards)
- `app/(tabs)/index.tsx` - Dashboard screen
- `app/(tabs)/add.tsx` - Add new item screen
- `app/(tabs)/alerts.tsx` - Location alerts screen
- `app/report.tsx` - End-of-day report (modal)
- `app/edit-item.tsx` - Edit item screen
- `components/RouteItemCard.tsx` - Card component for items
- `components/FilterBar.tsx` - Filter bar component
- `components/SummaryHeader.tsx` - Summary stats header
- `components/AddressPicker.tsx` - Vietnam address picker with province/district/ward cascade

## Features
- Dashboard with card view of passengers/cargo
- Filter by type (cargo/passenger/all)
- Total fee tracking (collected/pending)
- Add new items with smart fee parsing (150k, 1.5tr)
- Location-based alerts with configurable radius
- End-of-day report with stats
- Edit/delete items
- Mark items as completed

## Design
- Theme: Navy blue + Orange accent
- Font: Inter (Google Fonts)
- High contrast, large text for bus conductors
- Liquid glass tabs on iOS 26+

## Recent Changes
- Initial build: Full app with dashboard, add, alerts, report, and edit screens
- Added offline Vietnam address data (63 provinces with districts and wards) for delivery address selection
- Added AddressPicker component with cascading province > district > ward selection, search, and detail address input
- Updated @isaacs/brace-expansion 5.0.0 -> 5.0.1 and tar 7.5.6 -> 7.5.7 for security
