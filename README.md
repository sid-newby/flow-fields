# Flow Fields
![sidnewby.com](sidnewby.com.png)
See it in action at sidnewby.com

An interactive generative art experiment featuring particle systems driven by Perlin noise vector fields with dynamic color mapping.

## Features

- **Particle Systems**: Thousands of particles moving through a dynamically generated flow field
- **Perlin Noise**: Smooth, organic vector fields created using classic Perlin noise algorithms
- **Dynamic Color Mapping**: Four color modes for visualizing particle behavior
  - **Velocity**: Colors particles based on their speed (slow = teal, fast = pink)
  - **Position**: Colors based on canvas position with diagonal gradient blending
  - **Noise**: Colors determined by Perlin noise values at particle positions
  - **Monochrome**: Single accent color for a cleaner aesthetic
- **Adjustable Parameters**: Real-time controls for particle count, noise scale, flow strength, and max speed
- **Adaptive Performance**: Automatic particle count adjustment based on framerate
- **Keyboard Shortcuts**: Quick access to reset and color cycling functions

## Tech Stack

- [Next.js 16](https://nextjs.org/) — React framework with App Router
- [React 19](https://react.dev/) — UI library
- [Tailwind CSS v4](https://tailwindcss.com/) — Utility-first CSS framework
- [TypeScript](https://www.typescriptlang.org/) — Type safety and enhanced developer experience

## Getting Started

```bash
# Install dependencies
npm install
# or
bun install

# Run development server
npm run dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to view the experiment in your browser.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Reset particle positions |
| `C` | Cycle through color modes |

## How It Works

Flow fields are created using Perlin noise to generate smooth, continuous directional forces across a 2D grid. Each particle:

1. Samples the flow field at its current position
2. Applies a force in the direction indicated by the noise value
3. Updates its velocity and position using basic physics
4. Wraps around canvas edges for continuous motion
5. Leaves a fading trail by drawing a line from its previous position

The result is organic, fluid motion that creates mesmerizing patterns as thousands of particles flow together.

## Performance Optimizations

- Pre-calculated flow field grid with bilinear interpolation for smooth particle movement
- Adaptive particle count based on FPS to maintain smooth animation
- Batched rendering for monochrome mode (single stroke call for all particles)
- Efficient Float32Array storage for the flow field grid

## License

MIT
