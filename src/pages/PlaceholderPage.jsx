import { Link } from 'react-router-dom';

export const PlaceholderPage = ({ title, description }) => {
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-4">{title}</h1>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
        <p className="text-gray-600 mb-6">{description}</p>
        <Link to="/dashboard" className="text-blue-600 hover:text-blue-700 font-medium">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
};
