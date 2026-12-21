import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useWordTracking } from '../game-room/services/useWordTracking';
import { useGameWebSocket } from '../game-room/services/useGameWebSocket';
import { GameBoard } from '../game-room/components/GameBoard';
import { WordLists } from '../game-room/components/WordLists';
import { toast } from 'react-toastify';
import { lobbyAPI } from '../../services/api';
import { notifyBoardScoresUpdated } from '../../utils/boardAlerts';
import '../game-room/GameRoom.css';
import './UniqueBoardPage.css';

export default function UniqueBoardGameRoom() {
  const { uniqueBoardId } = useParams<{ uniqueBoardId: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const token = localStorage.getItem('access_token') || '';
  const isGuest = !authLoading && (!user || !token);

  const [showStartButton, setShowStartButton] = useState(true);
  const [showBackButton, setShowBackButton] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [boardTitle, setBoardTitle] = useState<string>('Unique Board');

  useEffect(() => {
    const fetchBoardTitle = async () => {
      if (!uniqueBoardId) return;
      try {
        const data = await lobbyAPI.getUniqueBoards();
        const boardsData = data.boards || [];
        const board = boardsData.find((b: { id: number }) => b.id === parseInt(uniqueBoardId, 10));
        if (board?.title) {
          setBoardTitle(board.title);
        }
      } catch (error) {
        console.error('Error fetching unique board title:', error);
      }
    };

    fetchBoardTitle();
  }, [uniqueBoardId]);

  const wordTrackingRef = useRef<{
    initializeWordLists: (wordsByLength: Record<string, string[]>) => void;
  } | null>(null);

  const wsUrl = useMemo(() => {
    if (!uniqueBoardId) return '';
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
    const djangoBaseUrl = apiBaseUrl.replace('/api', '');
    const wsBaseUrlEnv = import.meta.env.VITE_WS_BASE_URL;
    const wsBaseUrl = wsBaseUrlEnv
      ? wsBaseUrlEnv.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:')
      : djangoBaseUrl.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
    return `${wsBaseUrl}/ws/uniqueboard/play/${uniqueBoardId}/`;
  }, [uniqueBoardId]);

  const {
    connectionState,
    gameState,
    timerState,
    hasBoardBeenShown,
    previousBoard,
    reconnect,
    resetState,
    sendJson,
  } = useGameWebSocket({
    roomId: uniqueBoardId,
    token,
    isGuest,
    wsUrl,
    initializeWordLists: (wordsByLength) => {
      wordTrackingRef.current?.initializeWordLists(wordsByLength);
    },
    onScoreInChat: () => {},
    onMessage: (message) => {
      if (message.type === 'SHOW_BACK_BUTTON') {
        setShowBackButton(true);
      }
      if (message.type === 'ERROR') {
        toast.error(message.message || 'An error occurred');
        if (
          message.code === 'ALREADY_PLAYED' ||
          message.code === 'ACCESS_DENIED' ||
          message.code === 'AUTH_REQUIRED'
        ) {
          setTimeout(() => {
            navigate('/unique-boards');
          }, 2000);
        }
      }
    },
  });

  const {
    wordsFound,
    handleWordSubmit,
    initializeWordLists,
    wordCounts,
    wordCountMax,
    wordsByLength,
    submitFinalScore,
  } = useWordTracking(gameState);

  const handleStartGame = useCallback(() => {
    if (sendJson && !gameStarted) {
      sendJson({ type: 'START_GAME' });
      setShowStartButton(false);
      setGameStarted(true);
    }
  }, [sendJson, gameStarted]);

  const prevGameStatusRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const currentStatus = gameState?.gameStatus;
    const prevStatus = prevGameStatusRef.current;

    if (prevStatus === 'playing' && currentStatus === 'finished' && sendJson) {
      submitFinalScore(sendJson);
      notifyBoardScoresUpdated();
    }

    prevGameStatusRef.current = currentStatus;
  }, [gameState?.gameStatus, gameState?.finalScores, submitFinalScore, sendJson]);

  useEffect(() => {
    wordTrackingRef.current = {
      initializeWordLists,
    };
  }, [initializeWordLists]);

  useEffect(() => {
    if (gameState?.gameStatus === 'finished') {
      setShowBackButton(true);
    }
  }, [gameState?.gameStatus]);

  useEffect(() => {
    if (gameState?.gameStatus === 'playing') {
      setShowStartButton(false);
      setGameStarted(true);
    } else if (gameState?.gameStatus === 'waiting' && !gameStarted) {
      setShowStartButton(true);
    }
  }, [gameState?.gameStatus, gameStarted]);

  useEffect(() => {
    if (uniqueBoardId) {
      const timeoutId = setTimeout(() => {
        resetState();
        setShowStartButton(true);
        setShowBackButton(false);
        setGameStarted(false);
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [uniqueBoardId, resetState]);

  if (!uniqueBoardId) {
    return <div className="game-room-error">Invalid unique board ID</div>;
  }

  if (authLoading) {
    return (
      <div className="game-room">
        <div className="loading-state">Loading...</div>
      </div>
    );
  }

  if (isGuest) {
    return (
      <div className="game-room">
        <div className="login-prompt">
          Please log in to play the Unique Board.
        </div>
      </div>
    );
  }

  const gameFinished = gameState?.gameStatus === 'finished';

  return (
    <div className="game-room">
      {gameState && (
        <div className="game-content">
          <div className="game-header">
            {showBackButton && (
              <div className="pagination-left-container">
                <button
                  className="pagination-btn"
                  onClick={() => {
                    navigate(uniqueBoardId ? `/unique-boards?board=${uniqueBoardId}` : '/unique-boards');
                  }}
                  aria-label="Back to Unique Boards"
                >
                </button>
                <span className="pagination-text">Back to Unique Boards</span>
              </div>
            )}
            <h1 className="daily-board-game-title">{boardTitle}</h1>
          </div>

          {gameFinished && (
            <div className="unique-board-pending-banner">
              Your words are saved. Scores stay hidden until this board’s 24-hour window ends, because only words nobody else found will score.
            </div>
          )}

          <div className="game-main-layout">
            <div className={`board-section ${connectionState !== 'open' ? 'disconnected' : ''}`}>
              {connectionState !== 'open' && (
                <div className="connection-overlay">
                  <div className="connection-overlay-content">
                    <span className="status-icon">🎮</span>
                    <span className="status-text">
                      {connectionState === 'connecting' && 'Connecting to game...'}
                      {connectionState === 'reconnecting' && 'Reconnecting game...'}
                      {connectionState === 'closed' && 'Game connection closed'}
                      {connectionState === 'closing' && 'Game connection closing...'}
                    </span>
                    {(connectionState === 'reconnecting' || connectionState === 'closed') && (
                      <button onClick={reconnect} className="reconnect-button">
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showStartButton && connectionState === 'open' && gameState.gameStatus === 'waiting' && (
                <div className="start-game-overlay">
                  <button
                    className="start-game-button"
                    onClick={handleStartGame}
                  >
                    Start Game
                  </button>
                </div>
              )}

              <GameBoard
                gameState={gameState}
                hasBoardBeenShown={hasBoardBeenShown}
                previousBoard={previousBoard}
                timerState={timerState}
                onWordSubmit={(word) => {
                  handleWordSubmit(word);
                }}
                wordsFound={wordsFound}
                boardWords={gameState.boardWords as string[] | undefined}
                wordCounts={wordCounts}
                wordCountMax={wordCountMax}
              />
            </div>
          </div>

          <WordLists
            wordsByLength={gameState.wordsByLength || wordsByLength}
            wordsFound={wordsFound}
            gameStatus={gameFinished ? 'playing' : gameState.gameStatus}
            hasFinalScores={false}
            boojum={gameState.boojum}
            snark={gameState.snark}
            language={gameState.language}
            foundWordsOnly={true}
            hideWordScores={true}
            showColorBanner={false}
          />
        </div>
      )}

      {!gameState && (
        <div className="loading-state">
          {connectionState === 'open'
            ? 'Loading game state...'
            : connectionState === 'closed'
              ? 'Game connection closed'
              : 'Connecting to game...'}
        </div>
      )}
    </div>
  );
}
