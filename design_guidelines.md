# Design Guidelines: Task Submit Web App

## Design Approach
**Utility-First Design System** - This is a productivity/workflow application requiring clarity, efficiency, and intuitive navigation. We'll create a clean, modern interface inspired by Linear and Notion's minimalist approaches, optimized for task management workflows.

## Core Design Principles
- **Clarity First**: Every element serves a functional purpose
- **Soft Elegance**: Light, airy aesthetic with gentle transitions
- **Workflow Efficiency**: Minimize clicks, maximize clarity

---

## Color Palette

### Light Mode (Primary)
**Base Colors:**
- Background Primary: `210 20% 98%` (soft white with blue undertone)
- Background Secondary: `210 15% 95%` (light grey)
- Surface: `0 0% 100%` (pure white for cards)

**Brand Colors:**
- Primary Blue: `210 100% 56%` (soft sky blue for CTAs)
- Primary Hover: `210 100% 48%` (deeper blue)
- Accent Light: `210 60% 90%` (very light blue for backgrounds)

**Semantic Colors:**
- Success: `150 60% 50%` (soft green for approved status)
- Pending: `45 100% 65%` (warm amber for pending)
- Danger: `0 0% 60%` (soft grey for delete - avoiding harsh red)
- Text Primary: `210 20% 20%` (dark blue-grey)
- Text Secondary: `210 15% 45%` (medium grey)
- Border: `210 15% 88%` (light grey border)

---

## Typography

**Font Family:**
- Primary: `'Inter', sans-serif` (via Google Fonts CDN)
- Monospace: `'JetBrains Mono', monospace` (for IDs/codes)

**Scale & Usage:**
- Hero/Page Titles: `text-3xl` (30px), `font-semibold`, `text-slate-800`
- Section Headers: `text-2xl` (24px), `font-semibold`, `text-slate-700`
- Card Titles: `text-lg` (18px), `font-medium`, `text-slate-800`
- Body Text: `text-base` (16px), `font-normal`, `text-slate-600`
- Labels: `text-sm` (14px), `font-medium`, `text-slate-500`
- Captions: `text-xs` (12px), `font-normal`, `text-slate-400`

---

## Layout System

**Spacing Primitives:** Use Tailwind units of `2, 4, 6, 8, 12, 16` for consistent rhythm
- Component padding: `p-4` or `p-6`
- Section spacing: `py-12` or `py-16`
- Card gaps: `gap-4` or `gap-6`
- Form field spacing: `space-y-4`

**Container Strategy:**
- Auth Pages: `max-w-md` (28rem) centered
- Member Portal: `max-w-4xl` (56rem) centered
- Admin Dashboard: `max-w-7xl` (80rem) with sidebar

**Grid Patterns:**
- Task Cards: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`
- Admin Tables: Full-width responsive tables with horizontal scroll on mobile

---

## Component Library

### Navigation
**Member Portal Header:**
- Fixed top, white background with subtle shadow
- Logo left, user info + logout right
- Height: `h-16`, padding: `px-6`

**Admin Dashboard Sidebar:**
- Fixed left, width: `w-64`
- Soft grey background `bg-slate-50`
- Navigation items with icon + label, hover state with light blue background

### Forms
**Input Fields:**
- White background, border `border-slate-300`
- Rounded: `rounded-lg`
- Padding: `px-4 py-3`
- Focus: ring-2 with primary blue, no border color change
- Labels above inputs with `text-sm font-medium text-slate-700`

**Primary Button:**
- Background: primary blue
- Padding: `px-6 py-3`
- Rounded: `rounded-lg`
- Font: `font-medium`
- Hover: slightly darker with subtle scale `hover:scale-[1.02]`
- Transition: `transition-all duration-200`

**Secondary Button:**
- Border: `border-2 border-slate-300`
- Background: white
- Text: `text-slate-700`
- Hover: light grey background

### Cards & Surfaces
**Standard Card:**
- White background
- Border: `border border-slate-200`
- Shadow: `shadow-sm` (subtle)
- Rounded: `rounded-xl`
- Padding: `p-6`
- Hover: `hover:shadow-md transition-shadow duration-200`

**Status Badges:**
- Approved: soft green background with darker green text
- Pending: amber background with darker amber text  
- Rejected: light grey background with grey text
- Padding: `px-3 py-1`, rounded: `rounded-full`, font: `text-xs font-medium`

### Data Display
**Admin Tables:**
- Header: light blue background `bg-blue-50`
- Rows: white with `hover:bg-slate-50` transition
- Borders: subtle `border-slate-200`
- Alternating row backgrounds for readability

**File Upload Area:**
- Dashed border `border-2 border-dashed border-slate-300`
- Light background `bg-slate-50`
- Rounded: `rounded-lg`
- Padding: `p-8`
- Upload icon centered with supporting text
- Drag-over state: blue border and background tint

### Modals & Overlays
**Confirmation Dialog:**
- Backdrop: semi-transparent dark overlay `bg-black/40`
- Modal: white, centered, `max-w-md`
- Rounded: `rounded-2xl`
- Shadow: `shadow-2xl`
- Padding: `p-6`
- Header with icon, descriptive text, action buttons at bottom

**Toast Notifications:**
- Position: top-right
- Success: soft green background
- Error: soft grey (avoiding red)
- Slide-in animation from right
- Auto-dismiss after 4 seconds

---

## Animations & Transitions
**Minimal, Purposeful Motion:**
- Page transitions: None (instant navigation for efficiency)
- Button interactions: `transition-all duration-200` for scale/color
- Card hovers: `transition-shadow duration-200`
- Modal entry: fade + scale from 95% to 100%
- Loading states: subtle pulse animation on skeletons

---

## Page-Specific Layouts

### Authentication Pages
- Centered card on soft gradient background `bg-gradient-to-br from-blue-50 to-slate-50`
- Logo at top
- Form in white card with shadow
- Register link/Login link at bottom

### Member Portal Dashboard
- Clean header with "+ Add Task" button prominent (primary blue)
- Task cards in responsive grid
- Empty state: centered illustration placeholder with encouraging text
- Search bar if needed: top-right of content area

### Admin Dashboard
- Left sidebar navigation (64px icons or full width with labels)
- Main content area with tabs: "Pending Requests" | "All Members" | "All Tasks"
- Search bar with WhatsApp filter prominent
- Action buttons (Approve/Reject) with appropriate colors
- Settings toggle for "Enable/Disable Add Note" feature

---

## Responsive Breakpoints
- Mobile: `< 768px` - Single column, collapsible sidebar
- Tablet: `768px - 1024px` - Two columns for cards
- Desktop: `> 1024px` - Full layout with sidebar + multi-column grids

---

## Accessibility
- All interactive elements have visible focus states (blue ring)
- Color contrast meets WCAG AA standards
- Form inputs have associated labels
- Buttons have clear, descriptive text
- Error messages are visible and announced