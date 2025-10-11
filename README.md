SeaClean Vision

A full-stack marine waste detection application that uses AI to identify and label waste objects in images and videos. Built with FastAPI backend and React frontend.

Features

- Image Detection: Upload marine images and detect waste objects with bounding boxes
- Video Analysis: Process video files frame-by-frame for waste detection
- Dataset Builder: Generate synthetic images and source real images for training data
- Real-time Processing: Asynchronous video processing with progress tracking
- Modern UI: Built with React, Tailwind CSS, and shadcn/ui components

Architecture

- Backend: FastAPI with MongoDB for data persistence
- Frontend: React with modern UI components
- AI Integration: Google Gemini for object detection, OpenAI for image generation
- Database: MongoDB for storing job status and results

Prerequisites

- Python 3.8+
- Node.js 16+
- MongoDB (local or cloud)
- Google Gemini API key
- OpenAI API key

Installation & Setup

Backend Setup

1. Navigate to backend directory:
   cd backend

2. Create virtual environment:
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate

3. Install dependencies:
   pip install -r requirements.txt

4. Set up environment variables:
   Create a .env file in the backend directory:
   GEMINI_API_KEY=your_gemini_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   MONGO_URL=mongodb://localhost:27017
   DB_NAME=test_database
   CORS_ORIGINS=http://localhost:3000

5. Start MongoDB (if running locally):
   mongod

6. Run the backend server:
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

Security Warning: The current implementation has API keys hardcoded in server.py. For production, you should:

1. Remove hardcoded keys from server.py
2. Use environment variables or a secure secrets management system
3. Never commit API keys to version control

MongoDB Configuration

- Default: mongodb://localhost:27017
- Database: test_database
- Collections: status_checks, video_jobs

API Endpoints

Core Endpoints
- GET /api/ - Health check
- GET /api/health - System health status
- POST /api/status - Create status check
- GET /api/status - Get status checks

Vision Detection
- POST /api/vision/detect-image - Detect objects in uploaded image

Video Processing
- POST /api/video/jobs - Create video analysis job
- GET /api/video/jobs/{job_id}/status - Get job status
- GET /api/video/jobs/{job_id}/result - Get job results

Dataset Building
- POST /api/dataset/synthetic - Generate synthetic images
- POST /api/dataset/seed - Get curated image URLs

Usage

Image Detection
1. Open the application in your browser
2. Navigate to the "Detector" section
3. Upload an image containing marine waste
4. Click "Detect Waste" to analyze the image
5. View results with bounding boxes and confidence scores

Video Analysis
1. Go to the "Video Analyzer" section
2. Upload a video file
3. Click "Analyze Video" to start processing
4. Monitor progress in real-time
5. View frame-by-frame analysis results

Dataset Building
1. Use the "Dataset Builder" section
2. Generate synthetic images with custom prompts
3. Source real images with keyword searches
4. Export results for training datasets

Testing

Run the test suite:
# Backend tests
cd backend
python -m pytest

# Frontend tests
cd frontend
npm test

Deployment

Backend Deployment
1. Set up production environment variables
2. Use a production WSGI server like Gunicorn
3. Configure reverse proxy (nginx)
4. Set up MongoDB cluster

Frontend Deployment
1. Build production bundle:
   npm run build
2. Deploy to static hosting (Vercel, Netlify, etc.)
3. Update API endpoints to production URLs

Project Structure

app/
├── backend/
│   ├── server.py          # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── __pycache__/       # Python cache
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utility functions
│   ├── public/            # Static assets
│   ├── package.json       # Node dependencies
│   └── tailwind.config.js # Tailwind configuration
├── tests/                 # Test files
└── README.md             # This file

Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

License

This project is licensed under the MIT License.

Troubleshooting

Common Issues

1. API Keys Not Working:
   - Verify API keys are correctly set
   - Check API key permissions and quotas
   - Ensure environment variables are loaded

2. MongoDB Connection Issues:
   - Verify MongoDB is running
   - Check connection string format
   - Ensure database permissions

3. CORS Errors:
   - Update CORS_ORIGINS in backend
   - Check frontend API endpoint configuration

4. Video Processing Fails:
   - Check video file format support
   - Verify file size limits
   - Monitor server resources

Support

For issues and questions:
- Check the GitHub issues page
- Review the API documentation
- Test with sample images/videos

Future Enhancements

- User authentication and authorization
- Batch processing capabilities
- Advanced filtering and search
- Export functionality for results
- Mobile app development
- Real-time video streaming analysis
- Integration with marine monitoring systems
