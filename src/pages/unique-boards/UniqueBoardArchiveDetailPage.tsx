import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-toastify';
import UniqueBoardPage from './UniqueBoardPage';

export default function UniqueBoardArchiveDetailPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user?.is_premium) {
      toast.error('Premium subscription required to access archives');
      navigate('/dashboard');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  if (!boardId) {
    navigate('/unique-boards/archive');
    return null;
  }

  if (authLoading || !isAuthenticated || !user?.is_premium) {
    return (
      <div className="daily-board-page">
        <div className="loading-state">Loading archive...</div>
      </div>
    );
  }

  return <UniqueBoardPage archiveBoardId={parseInt(boardId, 10)} />;
}
