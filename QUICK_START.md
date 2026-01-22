# 🚀 QUICK START GUIDE

## Getting Started in 3 Steps

### Step 1: Launch the Application
Simply **double-click `start.bat`** in the project folder.

The script will automatically:
- ✅ Check for Node.js
- ✅ Install dependencies (first run only)
- ✅ Start the development server
- ✅ Open your browser to http://localhost:3000

### Step 2: Try the Demo
Once the app loads:

1. **Click "Upload" in the top navigation**
2. **Scroll down to "Demo Files Available"**
3. **Click "Upload to Platform"** on any document (try "quarterly-business-review-q4-2025.txt" first)
4. **Watch the processing states**: queued → parsing → analyzing → completed (takes ~5 seconds)
5. **Click on the document** in the left sidebar to view it

### Step 3: Explore Features

#### 🔍 View AI Summary
- Once a document completes processing, you'll see:
  - Executive summary
  - Key findings with confidence scores
  - Document metadata

#### 🏷️ Explore Entities
- Look at the **right panel** to see extracted entities:
  - People (blue)
  - Organizations (purple)
  - Money (amber)
  - Dates (green)
  - And more...
- **Click any entity** to highlight it in the document

#### 🔎 Search Documents
- Click **"Search"** in the top navigation
- Type a keyword (try "revenue", "security", or "AI")
- See relevance-scored results with explanations

#### 📊 View Insights Dashboard
- Click **"Insights"** in the top navigation
- See cross-document analytics:
  - Most frequent entities
  - Topic clusters
  - Document statistics

## Demo Documents Explained

1. **quarterly-business-review-q4-2025.txt** - Great first document
   - Contains financial data, KPIs, people names, organizations
   - Perfect for testing all entity types

2. **ai-ethics-research-paper.txt** - Rich research content
   - Academic format with citations
   - Many technical terms and statistics

3. **security-incident-report-oct-2025.txt** - Technical analysis
   - Cybersecurity details
   - Dates, technologies, people

4. **merger-acquisition-agreement.txt** - Legal contract
   - Complex financial terms
   - Many organizations and money amounts

5. **corrupted-file-example.txt** - Error handling demo
   - **This will fail on purpose!**
   - Shows error state UI

## Common Questions

**Q: Does this require an internet connection?**
A: Yes, only for the initial `npm install`. After that, it runs completely offline.

**Q: Can I upload my own files?**
A: Yes! But note that only .txt files will work properly in this demo (PDF/DOCX parsing is simulated).

**Q: Where is the data stored?**
A: Everything is in your browser's memory. Refresh = data loss (no backend in this demo).

**Q: How do I stop the server?**
A: Press `Ctrl+C` in the terminal window that opened.

## Troubleshooting

**Problem**: "Node.js is not installed"
**Solution**: Download and install Node.js from https://nodejs.org/

**Problem**: Port 3000 already in use
**Solution**: Stop other applications using port 3000, or edit `vite.config.ts` to use a different port

**Problem**: Browser doesn't open automatically
**Solution**: Manually navigate to http://localhost:3000

## Next Steps

- Read the full [README.md](README.md) for technical details
- Explore the code in `src/` to see how it works
- Check out `src/services/aiEngine.ts` to see the mock AI logic

---

**Enjoy exploring the AI Document Intelligence Platform!** 🎉
