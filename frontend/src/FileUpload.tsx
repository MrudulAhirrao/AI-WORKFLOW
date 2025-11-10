// frontend/src/FileUpload.tsx

import React, { useState } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

export default () => {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFile(event.target.files[0]);
      setMessage('');
    }
  };

  const onUpload = async () => {
    if (!file) {
      setMessage('Please select a file first.');
      return;
    }

    setMessage('Uploading...');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/knowledge/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setMessage(`Success: ${response.data.filename} uploaded.`);
    } catch (error: any) {
      console.error('Error uploading file:', error);
      setMessage(`Error: ${error.response?.data?.detail || error.message}`);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-700">Upload a PDF:</p>
      <input
        type="file"
        accept=".pdf"
        onChange={onFileChange}
        className="block w-full text-sm text-gray-500
          file:mr-4 file:py-2 file:px-4
          file:rounded-full file:border-0
          file:text-sm file:font-semibold
          file:bg-blue-50 file:text-blue-700
          hover:file:bg-blue-100"
      />
      <button
        onClick={onUpload}
        disabled={!file}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg shadow-sm font-medium
          hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        Upload
      </button>
      {message && <p className="text-sm text-gray-600 mt-2">{message}</p>}
    </div>
  );
};