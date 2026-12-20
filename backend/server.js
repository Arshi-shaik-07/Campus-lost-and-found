const { app, connectDB } = require('./app');

if (!process.env.MONGO_URI) {
  console.error('Missing MONGO_URI environment variable.');
  process.exit(1);
}

connectDB()
  .then(() => {
    console.log('MongoDB connected');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
