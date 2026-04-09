import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [] as (number | '...')[];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <nav className="flex justify-center items-center space-x-2 mt-8" aria-label="ページネーション">
      {/* 前のページボタン */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors bg-transparent ${
          currentPage === 1
            ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
            : 'text-gray-700 dark:text-gray-300 hover:text-[#1DA1F2] dark:hover:text-[#1DA1F2] hover:bg-blue-50 dark:hover:bg-white/10'
        }`}
        aria-label="前のページ"
      >
        <ChevronLeft size={16} />
        <span className="hidden sm:inline">前へ</span>
      </button>

      {/* ページ番号 */}
      <div className="flex items-center space-x-1">
        {pageNumbers.map((page, index) => {
          if (page === '...') {
            return (
              <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">
                ...
              </span>
            );
          }

          const pageNumber = page as number;
          const isCurrentPage = pageNumber === currentPage;

          return (
            <button
              key={pageNumber}
              onClick={() => onPageChange(pageNumber)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isCurrentPage
                  ? 'bg-[#1DA1F2] text-white'
                  : 'bg-transparent text-gray-700 dark:text-gray-300 hover:text-[#1DA1F2] dark:hover:text-[#1DA1F2] hover:bg-blue-50 dark:hover:bg-white/10'
              }`}
              aria-label={`ページ ${pageNumber}`}
              aria-current={isCurrentPage ? 'page' : undefined}
            >
              {pageNumber}
            </button>
          );
        })}
      </div>

      {/* 次のページボタン */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors bg-transparent ${
          currentPage === totalPages
            ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
            : 'text-gray-700 dark:text-gray-300 hover:text-[#1DA1F2] dark:hover:text-[#1DA1F2] hover:bg-blue-50 dark:hover:bg-white/10'
        }`}
        aria-label="次のページ"
      >
        <span className="hidden sm:inline">次へ</span>
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}