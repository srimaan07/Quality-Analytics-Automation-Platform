FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend files
COPY . .

# Expose port
EXPOSE 5000

# Start Flask with Gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app:app"]
