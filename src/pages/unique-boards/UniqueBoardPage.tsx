import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useBoardTheme } from '../../contexts/BoardThemeContext';
import { lobbyAPI } from '../../services/api';
import { WordLists } from '../game-room/components/WordLists';
import { Username } from '../../components/Username';
import { ProfilePicture } from '../../components/ProfilePicture';
import { toast } from 'react-toastify';
import './UniqueBoardPage.css';
import '../game-room/GameRoom.css';

interface UniqueBoardScore {
  player_id: number | null;
  player_username: string;
  player_display_name: string;
  player_profile_url: string;
  player_profile_picture: string;
  player_chat_color: string;
  score: number | null;
  best_word: string | null;
  best_word_score: string | null;
  number_of_words: number | null;
  unique_word_count: number | null;
  is_current_user: boolean;
  points_tier?: string;
  crown_jewels?: string[];
  sceptre_jewels?: string[];
}

interface WordData {
  word: string;
  sum_players_found: number;
  players_found: (number | null)[];
  is_unique?: boolean;
}

interface UniqueBoard {
  id: number;
  title: string;
  date: string;
  type: 'normal' | 'bonus';
  time_limit: number;
  played: boolean;
  playable: boolean;
  scores_revealed: boolean;
  scores: UniqueBoardScore[];
  found_words?: string[];
  board_letters?: string[][];
  board_words?: string[];
  boojum?: number[][];
  words_by_length?: Record<string, WordData[]>;
  board_size?: number;
}

function foundWordsByLength(words: string[]): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  words.forEach((word) => {
    const key = word.length >= 9 ? '9+' : String(word.length);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(word);
  });
  return grouped;
}

export default function UniqueBoardPage({ archiveBoardId }: { archiveBoardId?: number }) {
  const [boards, setBoards] = useState<UniqueBoard[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<number | null>>(new Set());
  const [showBestWord, setShowBestWord] = useState(true);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isAuthenticated, user } = useAuth();
  const { darkMode } = useBoardTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const fetchBoards = async () => {
      try {
        if (archiveBoardId) {
          const boardData = await lobbyAPI.getUniqueBoardArchiveDetail(archiveBoardId);
          setBoards([boardData]);
          setCurrentPage(0);
          return;
        }
        const data = await lobbyAPI.getUniqueBoards();
        const boardsData = data.boards || [];
        setBoards(boardsData);

        const boardIdParam = searchParams.get('board');
        if (boardIdParam) {
          const boardId = parseInt(boardIdParam, 10);
          const boardIndex = boardsData.findIndex((board: UniqueBoard) => board.id === boardId);
          setCurrentPage(boardIndex !== -1 ? boardIndex : 0);
        } else {
          setCurrentPage(0);
        }
      } catch (error) {
        console.error('Error fetching unique boards:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBoards();
  }, [searchParams, archiveBoardId]);

  const currentBoard = boards[currentPage];
  const hasNext = currentPage > 0;
  const hasPrevious = currentPage < boards.length - 1;

  const handlePlay = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (currentBoard?.id && currentBoard.playable) {
      navigate(`/unique-boards/play/${currentBoard.id}`);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const togglePlayerFilter = (playerId: number | null, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);

    const player = boards[currentPage]?.scores?.find((s) => s.player_id === playerId);
    if (player?.is_current_user) {
      toast.info('Your words are already included by default');
      return;
    }

    const wasSelected = selectedPlayerIds.has(playerId);
    const playerName = player?.player_display_name || 'Player';
    setSelectedPlayerIds((prev) => {
      const next = new Set(prev);
      if (wasSelected) next.delete(playerId);
      else next.add(playerId);
      return next;
    });

    toastTimeoutRef.current = setTimeout(() => {
      toast.info(wasSelected ? `Removed ${playerName} from filter` : `Added ${playerName} to filter`);
      toastTimeoutRef.current = null;
    }, 0);
  };

  const getBonusLetters = (board: UniqueBoard): { boojum?: string; snark?: string } => {
    if (!board.boojum || !board.board_letters) return {};
    let boojumLetter: string | undefined;
    let snarkLetter: string | undefined;
    const boardSize = board.board_size || (board.board_letters?.[0]?.length || 4);
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        const bonusValue = board.boojum[row]?.[col] || 0;
        const letter = board.board_letters[row]?.[col];
        if (bonusValue === 1 && !snarkLetter && letter) snarkLetter = letter;
        else if (bonusValue === 2 && !boojumLetter && letter) boojumLetter = letter;
      }
    }
    return { boojum: boojumLetter, snark: snarkLetter };
  };

  if (loading) {
    return (
      <div className="daily-board-page">
        <div className="loading-state">Loading unique boards...</div>
      </div>
    );
  }

  if (!currentBoard) {
    return (
      <div className="daily-board-page">
        <div className="no-boards">No unique boards available</div>
      </div>
    );
  }

  const boardSize = currentBoard.board_size || (currentBoard.board_letters?.[0]?.length || 4);
  const totalCells = boardSize * boardSize;

  return (
    <div className="daily-board-page">
      <div className="daily-board-container">
        <div className="daily-board-pagination">
          <div className="pagination-top-left">
            {hasPrevious && (
              <div className="pagination-left-container">
                <button className="pagination-btn" onClick={() => setCurrentPage(currentPage + 1)} aria-label="Previous" />
                <span className="pagination-text">Previous</span>
              </div>
            )}
          </div>
          <div className="pagination-info">
            Board {currentPage + 1} of {boards.length}
          </div>
          {hasNext && (
            <div className="pagination-top-right">
              <div className="pagination-right-container">
                <span className="pagination-text">Next</span>
                <button className="pagination-btn" onClick={() => setCurrentPage(currentPage - 1)} aria-label="Next" />
              </div>
            </div>
          )}
        </div>

        <div className="daily-board-header">
          <div className="daily-board-date">{formatDate(currentBoard.date)}</div>
          <h1 className="daily-board-title">{currentBoard.title}</h1>
          <div className="daily-board-meta">
            <span className="board-type bonus">Unique words only</span>
            {currentBoard.type === 'bonus' && (
              <span className="board-type bonus">Bonus Letters</span>
            )}
            <span className="board-size">
              Size: <span className="size-value">{boardSize}x{boardSize}</span>
            </span>
            <span className="board-time-limit">
              Time Limit: <span className="time-value">{currentBoard.time_limit}s</span>
            </span>
          </div>
        </div>

        {!currentBoard.scores_revealed && (
          <div className="unique-board-status-banner">
            Only words that nobody else found will score. Live standings update as players finish. Best words and the solution appear after this board’s 24-hour window ends.
          </div>
        )}

        {currentBoard.playable && (
          <div className="daily-board-play-section">
            {isAuthenticated ? (
              <button className="play-board-btn" onClick={handlePlay}>
                Play Now
              </button>
            ) : (
              <div className="login-prompt">
                <em>Please <Link to="/login" style={{ color: 'var(--color-blue)', textShadow: 'var(--glow-blue-text)', textDecoration: 'none' }}>log in</Link> to play the Unique Board</em>
              </div>
            )}
          </div>
        )}

        {!currentBoard.playable && !currentBoard.played && currentBoard.scores_revealed && (
          <div className="unique-board-closed-banner">
            This Unique Board is closed. Scores are shown below.
          </div>
        )}

        {currentBoard.played && !currentBoard.scores_revealed && (
          <div className="unique-found-words">
            <div className="unique-board-pending-banner">
              You have played this board. Your found words are below. Best words stay hidden until the 24-hour window ends.
            </div>
            <h2>Your Words</h2>
            <WordLists
              wordsByLength={foundWordsByLength(currentBoard.found_words || [])}
              wordsFound={new Set((currentBoard.found_words || []).map((word) => word.toLowerCase()))}
              gameStatus="playing"
              foundWordsOnly={true}
              hideWordScores={true}
              showColorBanner={false}
            />
          </div>
        )}

        <div className="daily-board-scores-section">
            {currentBoard.scores.length > 0 ? (
              <div className="scores-table-container">
                <table className="scores-table">
                  <thead>
                    <tr>
                      <th className="rank-col"></th>
                      <th className="player-col"></th>
                      <th className="score-col">Score</th>
                      <th className="word-col">Best Word</th>
                      <th className="words-col">Unique</th>
                      <th className="word-toggle-col">
                        <button
                          className={`toggle-header-btn ${showBestWord ? 'best-word-mode' : 'words-mode'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowBestWord(!showBestWord);
                          }}
                        >
                          {showBestWord ? 'Best Word' : 'Unique'}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentBoard.scores.map((score, index) => (
                      <tr
                        key={score.player_id || index}
                        className={`${score.is_current_user ? 'current-user-score' : ''} ${selectedPlayerIds.has(score.player_id) ? 'player-filter-selected' : ''}`}
                        onClick={(e) => !score.is_current_user && togglePlayerFilter(score.player_id, e)}
                        style={{ cursor: score.is_current_user ? 'default' : 'pointer' }}
                      >
                        <td className="rank-col">{index + 1}</td>
                        <td className="player-col">
                          <div className="player-info" onClick={(e) => e.stopPropagation()} role="presentation">
                            <ProfilePicture
                              profilePictureUrl={score.player_profile_picture}
                              profileUrl={score.player_profile_url}
                              chatColor={score.player_chat_color}
                              size={40}
                              showBorder={true}
                              pointsTier={score.points_tier}
                              crownJewels={score.crown_jewels}
                              sceptreJewels={score.sceptre_jewels}
                            />
                            <Username
                              username={score.player_display_name}
                              profileUrl={score.player_profile_url}
                              chatColor={score.player_chat_color}
                            />
                          </div>
                        </td>
                        <td className="score-col">{score.score ?? 0} <span className="score-pts">pts</span></td>
                        <td className="word-col">
                          <div className="best-word-container">
                            {currentBoard.scores_revealed && score.best_word ? (
                              <span className="best-word-text">{score.best_word}</span>
                            ) : (
                              <span className="hidden-word">*****</span>
                            )}
                            {currentBoard.scores_revealed && score.best_word_score != null && score.best_word_score !== '' && (
                              <span className="best-word-score">
                                {score.best_word_score}<span className="best-word-score-pts">pts</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="words-col">{score.unique_word_count ?? 0}</td>
                        <td className="word-toggle-col">
                          {showBestWord ? (
                            <div className="best-word-container">
                              {currentBoard.scores_revealed && score.best_word ? (
                                <span className="best-word-text">{score.best_word}</span>
                              ) : (
                                <span className="hidden-word">*****</span>
                              )}
                            </div>
                          ) : (
                            <span className="words-count">{score.unique_word_count ?? 0}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="no-scores">No scores yet</div>
            )}
        </div>

        {currentBoard.scores_revealed && currentBoard.board_letters && currentBoard.words_by_length && (
          <div className="daily-board-solution">
            <h2 className="solution-title">Board Solution</h2>
            <div className="board-display-container">
              <div className="board-wrapper">
                <div
                  id="unique-board"
                  className={`board ${darkMode ? 'board-dark' : 'board-light'}`}
                  style={{
                    gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: totalCells }, (_, i) => {
                    const row = Math.floor(i / boardSize);
                    const col = i % boardSize;
                    const letter = currentBoard.board_letters?.[row]?.[col] || '';
                    let bonusValue = 0;
                    if (currentBoard.boojum && Array.isArray(currentBoard.boojum) && currentBoard.boojum[row]) {
                      bonusValue = currentBoard.boojum[row][col] || 0;
                    }
                    const isSnark = bonusValue === 1;
                    const isBoojum = bonusValue === 2;

                    return (
                      <div
                        key={i}
                        className={`letter ${darkMode ? 'dark-mode' : 'light-mode'} ${isSnark ? 'snark' : ''} ${isBoojum ? 'boojum' : ''}`}
                        data-x={row}
                        data-y={col}
                        data-index={i}
                        data-letter={letter}
                      >
                        <div className="letValue">{letter}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <h3 className="word-list-title">All Words</h3>
            {selectedPlayerIds.size > 0 && (
              <div className="player-filter-banner">
                <span className="filter-label">Filtered by:</span>
                {Array.from(selectedPlayerIds).map((playerId) => {
                  const player = currentBoard.scores.find((s) => s.player_id === playerId);
                  return player ? (
                    <span
                      key={playerId}
                      className="filtered-player-name"
                      style={{ color: player.player_chat_color }}
                      onClick={(e) => {
                        togglePlayerFilter(playerId, e);
                      }}
                    >
                      {player.player_display_name}
                    </span>
                  ) : null;
                })}
                <button
                  className="clear-filter-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPlayerIds(new Set());
                    toast.info('Filter cleared - showing all players');
                  }}
                >
                  Clear Filter
                </button>
              </div>
            )}
            {selectedPlayerIds.size === 0 && (
              <div className="player-filter-banner">
                <span className="filter-label">Showing: All players</span>
                <span className="filter-hint">select players to add filters</span>
              </div>
            )}
            {(() => {
              const { boojum, snark } = getBonusLetters(currentBoard);
              const wordsByLengthForComponent: Record<string, Record<string, WordData>> = {};
              Object.keys(currentBoard.words_by_length || {}).forEach((length) => {
                wordsByLengthForComponent[length] = {};
                currentBoard.words_by_length![length].forEach((wordData) => {
                  wordsByLengthForComponent[length][wordData.word] = wordData;
                });
              });
              return (
                <WordLists
                  wordsByLength={wordsByLengthForComponent}
                  wordsFound={new Set()}
                  gameStatus="finished"
                  hasFinalScores={true}
                  boojum={boojum}
                  snark={snark}
                  currentUserId={user?.id || null}
                  filteredPlayerIds={selectedPlayerIds}
                  showColorBanner={true}
                  showDefinitionBanner={true}
                />
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
