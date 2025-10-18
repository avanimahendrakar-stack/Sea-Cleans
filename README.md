SeaClean Vision

A comprehensive marine waste detection application that uses AI to identify and label waste objects in images and videos. Built with FastAPI backend and React frontend, featuring advanced computer vision capabilities and a modern, responsive user interface.

Overview

SeaClean Vision is an AI-powered marine waste detection system designed to help identify and analyze pollution in marine environments. The application combines cutting-edge computer vision with an intuitive web interface to provide accurate waste detection and analysis capabilities.

Features

Core Functionality
- Image Detection: Upload marine images and detect waste objects with precise bounding boxes
- Video Analysis: Process marine videos with frame-by-frame analysis and asynchronous processing
- Dataset Builder: Generate synthetic images and source real images for training data
- Confidence Filtering: Adjustable confidence thresholds for detection results
- Real-time Processing: Live progress tracking for video analysis jobs

Technical Features
- Modern UI: Built with React 19, Tailwind CSS, and shadcn/ui components
- Responsive Design: Mobile-first approach with adaptive layouts
- Dark/Light Mode: CSS variables support for theme switching
- Toast Notifications: Real-time feedback with Sonner toast system
- Canvas Rendering: Custom bounding box visualization on images
- File Upload: Drag-and-drop support for images and videos

Architecture

Backend (FastAPI)
- Framework: FastAPI with async/await support
- Database: MongoDB with Motor async driver
- AI Integration: Google Gemini 2.5 Flash for object detection
- Video Processing: OpenCV for frame extraction and analysis
- Image Processing: PIL (Pillow) for image manipulation
- API Keys: OpenAI for synthetic image generation

Frontend (React)
- Framework: React 19 with modern hooks
- Styling: Tailwind CSS with custom design system
- Components: shadcn/ui component library (40+ components)
- Routing: React Router DOM v7
- HTTP Client: Axios for API communication
- Build Tool: CRACO for enhanced Create React App configuration

Technology Stack

Backend Dependencies
- FastAPI (0.110.1) - Modern Python web framework
- Motor (3.3.1) - Async MongoDB driver
- Google GenAI (1.42.0) - Gemini AI integration
- OpenAI (2.2.0) - GPT image generation
- OpenCV (4.12.0.88) - Computer vision library
- Pillow (11.3.0) - Image processing
- Pydantic (2.12.0) - Data validation
- Uvicorn (0.25.0) - ASGI server

Frontend Dependencies
- React (19.0.0) - UI framework
- React Router DOM (7.5.1) - Client-side routing
- Tailwind CSS (3.4.17) - Utility-first CSS framework
- Radix UI - Headless UI components (40+ components)
- Lucide React (0.507.0) - Icon library
- Axios (1.8.4) - HTTP client
- Sonner (2.0.3) - Toast notifications
- Class Variance Authority (0.7.1) - Component variants

Prerequisites

- Python 3.8+ with pip
- Node.js 16+ with npm/yarn
- MongoDB (local or cloud instance)
- Google Gemini API Key (for object detection)
- OpenAI API Key (for synthetic image generation)

Installation & Setup

Backend Setup

1. Navigate to backend directory:
   cd backend

2. Create virtual environment:
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate

3. Install dependencies:
   pip install -r requirements.txt

4. Start MongoDB (if running locally):
   mongod

5. Run the backend server:
   python server.py
   The API will be available at http://localhost:8000

Frontend Setup

1. Navigate to frontend directory:
   cd frontend

2. Install dependencies:
   npm install
   # or
   yarn install

3. Start the development server:
   npm start
   # or
   yarn start
   The frontend will be available at http://localhost:3000

Configuration

API Keys Setup
API keys are pre-configured in server.py for easy setup:
- Gemini API Key: Already embedded for object detection
- OpenAI API Key: Embedded for synthetic image generation

MongoDB Configuration
- Connection: mongodb://localhost:27017
- Database: test_database
- Collections: status_checks, video_jobs

Frontend Configuration
- Backend URL: http://127.0.0.1:8000 (configurable in App.js)
- API Base: /api prefix for all endpoints
- Build Tool: CRACO with custom webpack configuration

API Endpoints

Core Endpoints
- GET /api/ - Health check and API status
- GET /api/health - System health with API key validation
- POST /api/status - Create status check record
- GET /api/status - Retrieve status check history

Vision Detection
- POST /api/vision/detect-image - Detect objects in uploaded image
  - Input: Multipart form data with image file
  - Output: Detection results with bounding boxes and confidence scores

Video Processing
- POST /api/video/jobs - Create video analysis job
  - Parameters: fps (default: 1.0), max_frames (default: 60)
  - Output: Job ID and status
- GET /api/video/jobs/{job_id}/status - Get job progress
- GET /api/video/jobs/{job_id}/result - Get analysis results

Dataset Builder
- POST /api/dataset/synthetic - Generate synthetic images
  - Input: Prompt, count, size, quality parameters
  - Output: Generated images with auto-annotations
- POST /api/dataset/seed - Source real images
  - Input: Keywords and count
  - Output: Curated image URLs

Usage

Image Detection
1. Open the application in your browser (http://localhost:3000)
2. Navigate to the "Image Waste Detector" section
3. Upload an image containing marine waste (drag & drop or file picker)
4. Click "Detect Waste" to analyze the image
5. View results with:
   - Bounding boxes overlaid on the image
   - Confidence scores for each detection
   - Adjustable confidence threshold slider
   - Detailed detection list

Video Analysis
1. Navigate to the "Video Analyzer" section
2. Upload a marine video file
3. Click "Analyze Video" to start processing
4. Monitor progress with real-time status updates
5. View frame-by-frame analysis results

Dataset Building
1. Navigate to the "Dataset Builder" section
2. Synthetic Generation: Enter prompts to generate AI-created images
3. Auto-Source: Search for real marine pollution images
4. Combine both approaches for comprehensive training datasets

Testing

Backend Tests
cd backend
python -m pytest

Frontend Tests
cd frontend
npm test
# or
yarn test

Project Structure

app/
├── backend/
│   ├── server.py              # FastAPI application with all endpoints
│   ├── requirements.txt       # Python dependencies (85 packages)
│   └── __pycache__/           # Python bytecode cache
├── frontend/
│   ├── src/
│   │   ├── App.js             # Main React application component
│   │   ├── App.css            # Application styles
│   │   ├── index.js           # React entry point
│   │   ├── index.css          # Global styles with Tailwind
│   │   ├── components/
│   │   │   └── ui/            # shadcn/ui components (40+ files)
│   │   │       ├── button.jsx
│   │   │       ├── card.jsx
│   │   │       ├── input.jsx
│   │   │       ├── progress.jsx
│   │   │       ├── tabs.jsx
│   │   │       └── ... (35+ more components)
│   │   ├── hooks/
│   │   │   └── use-toast.js   # Toast notification hook
│   │   └── lib/
│   │       └── utils.js       # Utility functions (cn helper)
│   ├── public/
│   │   └── index.html         # HTML template
│   ├── package.json           # Node.js dependencies and scripts
│   ├── package-lock.json      # Dependency lock file
│   ├── yarn.lock              # Yarn lock file
│   ├── tailwind.config.js     # Tailwind CSS configuration
│   ├── postcss.config.js      # PostCSS configuration
│   ├── craco.config.js        # CRACO webpack configuration
│   ├── components.json        # shadcn/ui configuration
│   ├── jsconfig.json          # JavaScript configuration
│   └── README.md              # Frontend-specific documentation
├── tests/
│   └── __init__.py            # Python test package
└── README.md                  # This comprehensive documentation

UI Components

The application uses a comprehensive set of shadcn/ui components:

Form Components
- Button, Input, Textarea, Label
- Checkbox, Radio Group, Switch
- Select, Combobox, Command
- Form validation with React Hook Form

Layout Components
- Card, Separator, Scroll Area
- Tabs, Accordion, Collapsible
- Sheet, Dialog, Drawer
- Navigation Menu, Breadcrumb

Feedback Components
- Toast, Alert, Progress
- Skeleton, Badge
- Tooltip, Popover, Hover Card

Data Display
- Table, Avatar
- Calendar, Carousel
- Pagination, Toggle Group

Deployment

Backend Deployment
1. Environment Setup: Configure production environment variables
2. WSGI Server: Use Gunicorn or Uvicorn for production
3. Reverse Proxy: Configure nginx for load balancing
4. Database: Set up MongoDB cluster (Atlas recommended)
5. API Keys: Secure environment variable management

Frontend Deployment
1. Build Production Bundle:
   cd frontend
   npm run build
2. Static Hosting: Deploy to Vercel, Netlify, or similar
3. API Configuration: Update backend URLs for production
4. CDN: Configure content delivery network for assets

Development

Backend Development
- Hot Reload: Automatic server restart on code changes
- API Documentation: Auto-generated OpenAPI docs at /docs
- Logging: Structured logging with configurable levels
- Error Handling: Comprehensive error responses

Frontend Development
- Hot Module Replacement: Instant updates during development
- Path Aliases: @/ prefix for src directory imports
- CSS Variables: Theme system with CSS custom properties
- Component Library: Consistent design system with shadcn/ui

Troubleshooting

Common Issues

1. API Keys Not Working:
   - Verify API keys are correctly embedded in server.py
   - Check API key permissions and quotas
   - Ensure environment variables are loaded

2. MongoDB Connection Issues:
   - Verify MongoDB is running on port 27017
   - Check connection string format
   - Ensure database permissions and authentication

3. CORS Errors:
   - Update CORS_ORIGINS in backend configuration
   - Check frontend API endpoint configuration
   - Verify backend server is running

4. Video Processing Fails:
   - Check video file format support (MP4, AVI, MOV)
   - Verify file size limits (configured in FastAPI)
   - Monitor server resources and memory usage

5. Frontend Build Issues:
   - Clear node_modules and reinstall dependencies
   - Check Node.js version compatibility
   - Verify CRACO configuration

6. Component Styling Issues:
   - Ensure Tailwind CSS is properly configured
   - Check CSS variable definitions in index.css
   - Verify shadcn/ui component installation

Performance

Backend Optimization
- Async Processing: Non-blocking video analysis
- Background Tasks: Queue-based job processing
- Memory Management: Efficient image processing
- Database Indexing: Optimized MongoDB queries

Frontend Optimization
- Code Splitting: Lazy loading of components
- Bundle Analysis: Webpack bundle optimization
- Image Optimization: Efficient canvas rendering
- Caching: Browser caching strategies

Future Enhancements

Planned Features
- User Authentication: JWT-based user management
- Batch Processing: Multiple file upload and processing
- Advanced Filtering: Search and filter detection results
- Export Functionality: PDF reports and data export
- Mobile App: React Native mobile application
- Real-time Streaming: Live video analysis capabilities
- Marine Monitoring Integration: IoT sensor integration
- Machine Learning Pipeline: Custom model training interface

Technical Improvements
- Microservices Architecture: Service decomposition
- Containerization: Docker deployment
- CI/CD Pipeline: Automated testing and deployment
- Monitoring: Application performance monitoring
- Security: Enhanced authentication and authorization
- Scalability: Horizontal scaling capabilities

License

This project is licensed under the MIT License - see the LICENSE file for details.

Contributing

1. Fork the repository
2. Create a feature branch (git checkout -b feature/amazing-feature)
3. Commit your changes (git commit -m 'Add amazing feature')
4. Push to the branch (git push origin feature/amazing-feature)
5. Open a Pull Request

Development Guidelines
- Follow PEP 8 for Python code
- Use ESLint and Prettier for JavaScript/React
- Write tests for new functionality
- Update documentation for new features
- Use conventional commit messages

Support

For issues and questions:
- GitHub Issues: Report bugs and feature requests
- API Documentation: Visit /docs endpoint for interactive API docs
- Sample Data: Test with provided sample images and videos
- Community: Join discussions and share improvements

SeaClean Vision - Empowering marine conservation through AI-powered waste detection and analysis.
