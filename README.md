# Rahul Narayanan Portfolio | Revision 35

Open `index.html` in a browser, or run `python -m http.server 8000` in its folder and visit `http://localhost:8000`. The ZIP contains the complete static site with local fonts, images and the resume. No build or package installation is required.

## Design

The original RN logo and the name share one link back to the top. Only the logo lifts. The navigation bubble follows the pointer, keyboard focus and active section using the same offset as the navigation links. Theme changes use a 680 ms crossfade in browsers with View Transitions and a colour transition elsewhere. Light mode uses a subdued blue-grey background. The navbar spans nearly the full hero width with approximately 20% extra height. The theme button saves the visitor's preference locally when possible. The content sections share one width that scales with the available window width and height on desktop. Hover movement respects reduced motion.

The navigation restores the original me (2).zip v38 SVG turbulence/displacement filter and the matching shell, selection and theme-control paint values. A separate glass layer preserves the current responsive layout and combined phone header. Browsers without SVG backdrop-filter support use the original blur fallback. The logo-only launch screen retains the supplied custom fade timings. It uses CSS only and is skipped for reduced motion. The cost comparison bars replay after the entire graph leaves the viewport and enters again. The theme control restores the original 1 px hover lift and blue tint and adds the same diagonal glass reflection as the content panels. Each content panel has a diagonal reflection on hover, disabled for touch and reduced motion. The page uses the soft radial gradients and fixed edge lighting of the original portfolio. Cards use translucent gradients and highlights to avoid repeatedly filtering the page as it scrolls. Edit colours, navigation and spacing in `assets/css/styles.css`.

The education table retains its original width and full degree wording; the variable font width adjusts to the available space on desktop. The two featured project illustrations loop every five seconds while visible on desktop and mobile. Reduced motion keeps both still.

## LiDAR

The sensor scans the room and detects the pointer only while the dashed ring is visible. The hollow pointer is fully opaque. The 45% opaque dashed ring follows the native pointer in a separate layer underneath the text and LiDAR returns, and progressively fades as it crosses towards the navigation bar or an edge of the introductory section. Blue points map the walls. Gold points follow the outside of the ring, switching to the inside when it encloses the sensor. Each dot stays where it was measured as it fades, including wall points underneath the ring. Hiding the ring clears the gold returns. The simulation updates its target on scroll, even when the mouse is still. It caches geometry on layout changes and applies pointer positions directly to a separate compositor layer; the cursor itself is never replaced with the dashed ring. Phones omit the hero scan entirely. Stacked tablets retain it beneath the text. Range rings are static, and the canvas covers the scan area only. Canvas draws are batched and limited to 30 Hz when idle and 60 Hz during active pointer movement. Rendering pauses when the scan is off screen or the tab is hidden. Reduced motion gives a still scan. Speed, point lifetime and geometry are in `assets/js/main.js`.

## GitHub Pages

Extract the ZIP and keep `index.html` and the `assets` directory together at the root of the published branch. Keep filename capitalisation intact.

Samsung Internet fades colours in place over 680 ms and keeps a fixed toolbar colour.

Firefox uses a translucent gradient with native blur and saturation in place of SVG refraction.

The theme menu includes Light, Dark and Fire. Project animations require both an active Projects section and a visible illustration.
