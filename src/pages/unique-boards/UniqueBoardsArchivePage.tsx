import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { lobbyAPI } from '../../services/api';
import { toast } from 'react-toastify';
import './UniqueBoardPage.css';

interface ArchiveBoard {
  id: number;
  title: string;
  date: string;
  type: 'normal' | 'bonus';
  time_limit: number;
  played: boolean;
  playable: boolean;
  scores_revealed: boolean;
  number_of_words: number | null;
  board_size?: number;
}

export default function UniqueBoardsArchivePage() {
  const [boards, setBoards] = useState<ArchiveBoard[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fetchingRef = useRef(false);

  useEffect(() => {
    if (authLoading || fetchingRef.current) return;

    const fetchBoards = async () => {
      if (!isAuthenticated || !user?.is_premium) {
        toast.error('Premium subscription required to access archives');
        navigate('/dashboard');
        return;
      }

      fetchingRef.current = true;
      try {
        setLoading(true);
        const data = await lobbyAPI.getUniqueBoardsArchive(page, 20);
        setBoards(data.boards || []);
        setTotalPages(data.total_pages || 1);
        setHasNext(data.has_next || false);
        setHasPrevious(data.has_previous || false);
      } catch (error: any) {
        console.error('Error fetching unique boards archive:', error);
        if (error.response?.status === 403) {
          toast.error('Premium subscription required to access archives');
          navigate('/dashboard');
        } else {
          toast.error('Failed to load archive');
        }
      } finally {
        setLoading(false);
        fetchingRef.current = false;
      }
    };

    fetchBoards();
  }, [page, isAuthenticated, user, navigate, authLoading]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="daily-board-page">
        <div className="loading-state">Loading archive...</div>
      </div>
    );
  }

  return (
    <div className="daily-board-page">
      <div className="daily-board-container">
        <h1 className="daily-board-title">Unique Board Archive</h1>
        <div className="archive-boards-list">
          {boards.map((board) => (
            <div
              key={board.id}
              className="archive-board-item"
              onClick={() => navigate(`/unique-boards/archive/${board.id}`)}
            >
              <div className="archive-board-header">
                <h2 className="archive-board-title">{board.title}</h2>
                <span className="archive-board-date">{formatDate(board.date)}</span>
              </div>
              <div className="archive-board-info">
                <div className="archive-board-stat">
                  <span className="stat-label">Size:</span>
                  <span className="stat-value">{board.board_size || 4}x{board.board_size || 4}</span>
                </div>
                <div className="archive-board-stat">
                  <span className="stat-label">Words:</span>
                  <span className="stat-value">{board.scores_revealed ? (board.number_of_words ?? '—') : 'Hidden'}</span>
                </div>
                <div className="archive-board-stat">
                  <span className="stat-label">Status:</span>
                  <span className={`stat-value ${board.played ? 'played' : 'not-played'}`}>
                    {board.played ? 'Played' : board.playable ? 'Open' : 'Closed'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="archive-pagination">
          <button
            className="pagination-btn pagination-prev"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!hasPrevious || loading}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {totalPages}
          </span>
          <button
            className="pagination-btn pagination-next"
            onClick={() => setPage((p) => p + 1)}
            disabled={!hasNext || loading}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
