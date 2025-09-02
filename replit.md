# Overview

A real-time subtitle and translation application that combines live speech recognition with language translation capabilities. The application captures audio input through the browser's Web Speech API, transcribes speech to text, and optionally translates the content to different languages using external translation services. It features a modern React-based frontend with video overlay capabilities and a Node.js/Express backend with WebSocket support for real-time communication.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives for accessible, customizable components
- **Styling**: Tailwind CSS with custom CSS variables for theming, supporting dark mode
- **State Management**: React Query (TanStack Query) for server state management and built-in React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Speech Recognition**: Browser Web Speech API for real-time audio transcription
- **Media Handling**: Native Web APIs for camera/microphone access and audio level monitoring

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Real-time Communication**: WebSocket server for live transcription streaming
- **Session Management**: In-memory storage with interface for future database integration
- **API Design**: RESTful endpoints with WebSocket enhancement for real-time features

## Data Storage
- **Primary Database**: PostgreSQL (configured via Drizzle)
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Storage Abstraction**: Interface-based storage layer supporting both in-memory and database implementations
- **Session Data**: User sessions, subtitle sessions, and transcript records with proper relationships

## Translation System
- **Primary Service**: LibreTranslate API (self-hosted or public instance)
- **Fallback Strategy**: Returns original text if translation fails
- **Caching**: Client-side translation cache to reduce API calls
- **Language Support**: English, Hindi, and Kannada with extensible language detection

## Real-time Communication
- **WebSocket Implementation**: Native WebSocket API for bidirectional communication
- **Connection Management**: Automatic reconnection and connection status monitoring
- **Message Protocol**: JSON-based message format for different event types
- **Audio Streaming**: Real-time audio level monitoring and speech recognition results

## Development Environment
- **Build System**: Vite with hot module replacement and TypeScript support
- **Development Tools**: ESBuild for server bundling, tsx for development execution
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Asset Management**: Vite-based asset handling with alias support for clean imports

# External Dependencies

## Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Query for state management
- **Build Tools**: Vite, ESBuild, TypeScript compiler
- **Node.js Backend**: Express.js, WebSocket (ws library)

## UI and Styling
- **Component Library**: Radix UI primitives (@radix-ui/react-*)
- **Styling**: Tailwind CSS, PostCSS, Autoprefixer
- **Utility Libraries**: clsx, tailwind-merge, class-variance-authority
- **Icons**: Lucide React, Font Awesome (via CDN)

## Database and ORM
- **Database**: PostgreSQL via @neondatabase/serverless
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Validation**: Zod for schema validation and drizzle-zod integration

## Translation Services
- **LibreTranslate**: External translation API (configurable endpoint)
- **Language Detection**: Browser-based language detection with custom utilities

## Development and Deployment
- **Replit Integration**: Replit-specific plugins for development environment
- **Session Management**: connect-pg-simple for PostgreSQL session storage
- **Date Utilities**: date-fns for date manipulation
- **Form Handling**: React Hook Form with Hookform resolvers

## Browser APIs
- **Web Speech API**: For speech recognition (browser native)
- **MediaDevices API**: For camera and microphone access (browser native)
- **WebSocket API**: For real-time communication (browser native)
- **Web Audio API**: For audio level monitoring (browser native)