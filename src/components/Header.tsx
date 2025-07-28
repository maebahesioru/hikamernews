import { Link } from 'react-router-dom';

export default function Header() {
  return (
    <header className="bg-[#1DA1F2] text-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-center gap-3">
          <Link 
            to="/" 
            className="text-2xl md:text-3xl font-bold hover:text-blue-100 transition-colors duration-200"
          >
            ヒカマー新聞
          </Link>
        </div>
      </div>
    </header>
  );
}