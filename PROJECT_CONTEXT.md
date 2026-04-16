# PROJECT_CONTEXT.md

## 1. Project Overview

This project is an interactive campaign titled **“轻于昨日”**.

It is NOT a utility tool, NOT a traditional map, and NOT a gamified product.

Its core purpose is to create a **symbolic emotional experience**:
users can recognize, externalize, and temporarily release the “weight” they carry in daily life.

The experience is built around a campus context (Zhejiang University), but the focus is **emotional and narrative**, not geographic accuracy.

---

## 2. Core Concept

Inspired by an extension of “竺可桢两问”, the project introduces a third question:

> What kind of weight do we leave to the future?

However, this is NOT expressed in a grand or moralizing way.

Instead, “weight” is grounded in everyday student experience:
- academic pressure
- GPA anxiety
- internships and future uncertainty
- social comparison
- emotional exhaustion
- self-doubt

The project allows users to:
- acknowledge these weights
- place them somewhere external
- experience a subtle sense of “lighter than yesterday”

---

## 3. Role of the Map Page

The map page is the **core interaction surface**.

It is NOT a navigation tool.  
It is a **narrative container + interaction stage**.

The map represents a **ZJU campus-like space**, but:
- geographic precision is not important
- emotional association is important

Each location is:
- a **scene of emotional context**
- a **trigger point for interaction**

Examples:
- library → academic pressure / procrastination
- classroom → presentation anxiety / evaluation
- playground → body / performance / fatigue

---

## 4. User Experience Flow

A typical user flow:

1. User enters the map
2. User explores locations
3. User clicks a location (trigger point)
4. User is guided to **express or release something**
5. User completes a “drop action” (提交 / 放下 / 投递)
6. System responds with a **Drop**
7. Optionally, user enters a **Lottery interaction**
8. User exits with a subtle emotional shift (“lighter than yesterday”)

Important:
- The emotional experience is PRIMARY
- Interaction mechanics are SECONDARY

---

## 5. Drop System (Core Mechanism)

### Definition

A “Drop” is the system’s response after a user completes a release action.

It is NOT a reward in a traditional sense.

It is:
- symbolic
- emotional
- lightweight
- collectible (optional)

### Forms of Drop

A Drop may include:
- a short sentence
- a symbolic object
- a visual fragment
- a subtle animation

### Design Principles

- Must feel **contextual**, not random noise
- Must feel **quiet and meaningful**, not loud or gamified
- Must NOT resemble points, coins, or typical rewards

### Logic

- Drops are loosely associated with:
  - location
  - type of user input
- Some randomness is allowed, but not pure randomness

---

## 6. Lottery Mechanism (Secondary Layer)

### Positioning

Lottery is a **secondary extension AFTER Drop**, not a primary motivation.

Correct order:
1. Drop (emotional feedback)
2. THEN Lottery (optional real-world interaction)

### Purpose

To provide a **light real-world echo**, not to drive behavior.

### Constraints

- Must only trigger AFTER a valid user action
- Must NOT be accessible without participation
- Must NOT dominate the experience

### Design Rules

- Keep rewards **lightweight**
- Avoid strong economic incentives
- Avoid turning the system into a “reward farming loop”

### Tone

Even when losing, the feedback should remain:
- gentle
- consistent with emotional tone
- non-frustrating

---

## 7. Public Trace Layer

The map may include traces of other users.

These traces:
- should be visible but subtle
- should NOT overwhelm the interface
- should NOT feel like a social feed

Goal:
Create a sense that:
> “Others have also been here, and left something behind.”

---

## 8. Design Principles (Critical)

Codex MUST follow these principles when implementing:

### 1. Avoid Over-Gamification
- No points systems
- No leveling systems
- No aggressive reward loops

### 2. Maintain Emotional Tone
- Calm
- Minimal
- Slightly poetic, but not abstract or pretentious

### 3. Avoid Noisy UI
- No dense information
- No cluttered overlays
- No excessive animations

### 4. Prioritize Experience Flow
- Interaction should feel natural
- No forced steps
- No friction-heavy forms

### 5. Map is a Stage, Not a Tool
- Do not treat it as a functional map
- Treat it as an experience environment

---

## 9. Current Development Status

- Map page basic structure: DONE
- Interaction logic: PARTIAL / INCOMPLETE
- Drop system: NOT IMPLEMENTED
- Lottery system: NOT IMPLEMENTED
- Real backend integration: TBD

---

## 10. Implementation Notes for Codex

When making changes:

- Always preserve existing visual style
- Do NOT introduce generic UI patterns
- Do NOT assume typical product logic
- When unsure, prefer **simpler and quieter solutions**

If a feature risks:
- breaking tone
- introducing noise
- overcomplicating interaction

→ DO NOT implement it directly  
→ instead, explain the concern first

---
