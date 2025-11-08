import React, { useRef, useState, useEffect, useMemo, forwardRef } from "react";
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
} from "framer-motion";
import { Plus, Calendar, CheckCircle, Circle, Trash2 } from "lucide-react";

// Import styles
import "./index.css";
import "./todo-widget.css";

// Import date picker
import DatePicker from "react-datepicker";

// Import OpenAI hook
import { useOpenAiGlobal } from "./use-openai-global";

/* -------------------------- Inject datepicker CSS -------------------------- */
let __datepickerStylesInjected = false;
function injectDatepickerStylesOnce() {
  if (__datepickerStylesInjected) return;
  __datepickerStylesInjected = true;
  const css = `
  .react-datepicker {
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji";
    font-size: 12px;
    background: #fff;
    border: 1px solid rgba(0,0,0,0.10);
    border-radius: 10px;
    box-shadow: 0 10px 24px rgba(0,0,0,0.10);
    color: rgba(0,0,0,0.85);
    overflow: hidden;
    min-width: 232px;
    transform: translateX(calc(-100% + 32px));
  }
    .react-datepicker__aria-live { display: none; }
    .react-datepicker__month-container { float: none; }
    .react-datepicker__header {
    background: #fff;
    border-bottom: 1px solid rgba(0,0,0,0.08);
    padding: 0;
    text-align: center;
  }
    .react-datepicker__current-month, .react-datepicker-time__header, .react-datepicker-year-header {
    font-size: 12px;
    font-weight: 600;
    color: rgba(0,0,0,0.75);
  }
  .react-datepicker__day-names {
    display: flex;
    justify-content: center;
    gap: 0.2rem;
    margin: 0.2rem 0 0.1rem 0;
  }
  .react-datepicker__day-name, .react-datepicker__day, .react-datepicker__time-name {
    width: 2rem;
    line-height: 2rem;
    text-align: center;
    margin: 0.1rem;
    color: rgba(0,0,0,0.70);
  }
  .react-datepicker__day-name { color: rgba(0,0,0,0.45); font-weight: 600; }
  .react-datepicker__month { margin: 0.25rem 0.4rem 0.5rem; }
  .react-datepicker__week {
    display: flex;
    justify-content: center;
  }
  .react-datepicker__day:hover {
    background: rgba(0,0,0,0.06);
    border-radius: 6px;
    cursor:pointer;
  }
  .react-datepicker__day--selected, .react-datepicker__day--keyboard-selected {
    background: rgba(0,0,0,0.85);
    color: #fff;
    border-radius: 6px;
  }
  .react-datepicker__navigation { display: none !important; }
  .react-datepicker__triangle { display: none; }
  .react-datepicker-popper {
    position: absolute !important;
    z-index: 70;
  }
  `;
  const style = document.createElement("style");
  style.setAttribute("data-injected", "react-datepicker-minimal");
  style.textContent = css;
  document.head.appendChild(style);
}

/* Framer-motion wrappers */
const MotionCard = motion.div;

/* --------------------------------- Utils -------------------------------- */

function uid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return (
    (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).toUpperCase()
  );
}

function formatDueDate(d) {
  if (!d) return "";
  const parts = d.split("-");
  if (parts.length !== 3) return "";
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  const dt = new Date(y, (m || 1) - 1, day || 1);
  const now = new Date();
  const sameYear = dt.getFullYear() === now.getFullYear();
  const opts = sameYear
    ? { month: "short", day: "numeric" }
    : { month: "short", day: "numeric", year: "numeric" };
  return dt.toLocaleDateString(undefined, opts);
}

function parseYMD(s) {
  if (!s || typeof s !== "string") return null;
  const [y, m, d] = s.split("-").map((v) => parseInt(v, 10));
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toYMD(date) {
  if (!(date instanceof Date) || isNaN(date)) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function useClickOutside(ref, handler) {
  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) handler();
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [ref, handler]);
}

/* -------------------------- Todo Item Component --------------------------- */
function TodoItem({ item, updateItem, deleteItem, onToggleComplete }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const dateLabel = formatDueDate(item.dueDate);
  const selectedDate = parseYMD(item.dueDate);

  const handleTitleClick = () => {
    setIsEditing(true);
  };

  const handleTitleSubmit = () => {
    const newTitle = inputRef.current?.value.trim();
    if (newTitle && newTitle !== item.title) {
      updateItem(item.id, { title: newTitle });
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleTitleSubmit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="todo-widget-item"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Checkbox */}
      <button
        onClick={() => onToggleComplete(item.id)}
        className={`todo-widget-checkbox ${item.isComplete ? 'checked' : ''}`}
      >
        {item.isComplete && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{ width: '0.75rem', height: '0.75rem', backgroundColor: '#3b82f6', borderRadius: '50%' }}
          />
        )}
      </button>

      {/* Title */}
      <div className="todo-widget-content">
        {isEditing ? (
          <input
            ref={inputRef}
            defaultValue={item.title}
            onBlur={handleTitleSubmit}
            onKeyDown={handleKeyDown}
            className="todo-widget-title-input"
          />
        ) : (
          <div
            onClick={handleTitleClick}
            className={`todo-widget-title-text ${item.isComplete ? 'completed' : ''}`}
          >
            {item.title || 'Untitled todo'}
          </div>
        )}
      </div>

      {/* Due date */}
      {dateLabel && (
        <div className="todo-widget-due-date">
          {dateLabel}
        </div>
      )}

      {/* Delete button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: isHovered ? 1 : 0, scale: isHovered ? 1 : 0.8 }}
        className="todo-widget-delete"
        onClick={() => deleteItem(item.id)}
      >
        <Trash2 style={{ width: '1rem', height: '1rem' }} />
      </motion.button>
    </motion.div>
  );
}

/* ================================ Main App =================================== */
export function App() {
  const [todos, setTodos] = useState([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  
  // Reactively listen for toolOutput changes from ChatGPT
  const toolOutput = useOpenAiGlobal('toolOutput');
  const callTool = useOpenAiGlobal('callTool');
  const requestDisplayMode = useOpenAiGlobal('requestDisplayMode');
  const displayMode = useOpenAiGlobal('displayMode');

  useEffect(() => {
    injectDatepickerStylesOnce();
  }, []);

  // Request fullscreen display mode on mount
  useEffect(() => {
    if (requestDisplayMode && displayMode !== 'fullscreen') {
      // Request fullscreen mode when component mounts
      requestDisplayMode({ mode: 'fullscreen' }).catch(err => {
        console.error('Failed to request fullscreen:', err);
      });
    }
  }, [requestDisplayMode, displayMode]);

  // Reactively update todos when toolOutput changes
  useEffect(() => {
    if (toolOutput?.todos) {
      setTodos(toolOutput.todos);
      // Also save to local storage for persistence
      localStorage.setItem('chatgpt-todos', JSON.stringify(toolOutput.todos));
    } else {
      // Load from local storage on first load
      const storedTodos = localStorage.getItem('chatgpt-todos');
      if (storedTodos) {
        try {
          setTodos(JSON.parse(storedTodos));
        } catch (e) {
          console.error('Failed to parse stored todos:', e);
          setTodos([]);
        }
      }
    }
  }, [toolOutput]);

  // Save todos to local storage whenever they change
  useEffect(() => {
    if (todos.length > 0) {
      localStorage.setItem('chatgpt-todos', JSON.stringify(todos));
    }
  }, [todos]);

  const addTodo = async () => {
    if (!newTodoTitle.trim()) return;

    const title = newTodoTitle.trim();
    setNewTodoTitle('');

    // If callTool is available, use it to create via MCP server
    if (callTool) {
      try {
        await callTool('create-todo', { title });
      } catch (error) {
        console.error('Failed to create todo via tool:', error);
        // Fallback to local state if tool call fails
        const newTodo = {
          id: uid(),
          title,
          isComplete: false,
          note: '',
          dueDate: null,
          createdAt: new Date().toISOString()
        };
        setTodos(prev => [newTodo, ...prev]);
      }
    } else {
      // Fallback to local state if callTool not available
      const newTodo = {
        id: uid(),
        title,
        isComplete: false,
        note: '',
        dueDate: null,
        createdAt: new Date().toISOString()
      };
      setTodos(prev => [newTodo, ...prev]);
    }
  };

  const updateTodo = async (id, updates) => {
    if (callTool) {
      try {
        await callTool('update-todo', { id, ...updates });
      } catch (error) {
        console.error('Failed to update todo via tool:', error);
        // Fallback to local state
        setTodos(prev => prev.map(todo =>
          todo.id === id ? { ...todo, ...updates } : todo
        ));
      }
    } else {
      setTodos(prev => prev.map(todo =>
        todo.id === id ? { ...todo, ...updates } : todo
      ));
    }
  };

  const deleteTodo = async (id) => {
    if (callTool) {
      try {
        await callTool('delete-todo', { id });
      } catch (error) {
        console.error('Failed to delete todo via tool:', error);
        // Fallback to local state
        setTodos(prev => prev.filter(todo => todo.id !== id));
      }
    } else {
      setTodos(prev => prev.filter(todo => todo.id !== id));
    }
  };

  const toggleComplete = async (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    if (callTool) {
      try {
        await callTool('update-todo', { id, isComplete: !todo.isComplete });
      } catch (error) {
        console.error('Failed to toggle todo via tool:', error);
        // Fallback to local state
        setTodos(prev => prev.map(todo =>
          todo.id === id ? { ...todo, isComplete: !todo.isComplete } : todo
        ));
      }
    } else {
      setTodos(prev => prev.map(todo =>
        todo.id === id ? { ...todo, isComplete: !todo.isComplete } : todo
      ));
    }
  };

  const completedCount = todos.filter(todo => todo.isComplete).length;
  const totalCount = todos.length;

  return (
    <div className="todo-widget-container">
      <div className="todo-widget-card">
        {/* Header */}
        <div className="todo-widget-header">
          <h1 className="todo-widget-title">My Todos</h1>
          <p className="todo-widget-subtitle">
            {completedCount} of {totalCount} completed
          </p>
        </div>

        {/* Add new todo */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <input
            type="text"
            value={newTodoTitle}
            onChange={(e) => setNewTodoTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTodo()}
            placeholder="Add a new todo..."
            className="todo-widget-input"
          />
          <button
            onClick={addTodo}
            disabled={!newTodoTitle.trim()}
            className="todo-widget-button"
          >
            <Plus style={{ width: '1.25rem', height: '1.25rem' }} />
            Add
          </button>
        </div>

        {/* Todo list */}
        <div className="todo-widget-list scrollbar-hide">
          <AnimatePresence>
            {todos.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="todo-widget-empty"
              >
                No todos yet. Add one above to get started!
              </motion.div>
            ) : (
              <div>
                {todos.map((todo) => (
                  <TodoItem
                    key={todo.id}
                    item={todo}
                    updateItem={updateTodo}
                    deleteItem={deleteTodo}
                    onToggleComplete={toggleComplete}
                  />
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default App;

// Auto-mount if running in browser
if (typeof window !== 'undefined') {
  import('react-dom/client').then(({ createRoot }) => {
    const rootElement = document.getElementById('todo-root');
    if (rootElement) {
      const root = createRoot(rootElement);
      root.render(React.createElement(App));
    }
  });
}

