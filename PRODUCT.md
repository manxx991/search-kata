# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static web app using semantic HTML, CSS, and JavaScript, with a JSON word list and GitHub Pages deployment. This keeps the MVP lightweight and publishes without a server.

Requested animation libraries: GSAP for result transitions, Motion JavaScript for button feedback, and Lenis for desktop scrolling. Animation assets are version-pinned and served locally. Core search works independently of animation loading.

## Users

Primary users are Indonesian word puzzle players who need to find candidate words from one or more known starting letters.

## Product Purpose

The website returns Indonesian word candidates as the user types their starting letters. A single typed letter must be enough to show matching words.

## Positioning

Prefix search is the core interaction: the site narrows a locally available Indonesian word list from the first typed letter, without requiring a complete word or account.

## Operating Context

Users open the site during a word puzzle, enter a known first letter or prefix, scan matching words, and refine the prefix as they learn more letters. The interface is a web app intended for GitHub Pages.

## Capabilities and Constraints

- Search begins after one valid letter and matches word beginnings.
- The initial word list must have clear provenance and terms that permit its use and publication. KBBI data may be included only after its access and reuse terms are confirmed. Other open lists may be included when their licenses allow redistribution.
- Stack and deployment are set to a static web app on GitHub Pages for the MVP.
- Whether results include definitions, filters, or advanced puzzle constraints remains undecided and is outside the initial scope.

## Product Principles

- Show useful candidates as soon as the first letter is entered.
- Keep the search predictable: match prefixes and explain empty results clearly.
- Publish only word data with documented provenance and reuse rights.
