import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'motion/react';
import {
  Plus,
  Star,
  Trash2,
  FolderGit2,
  Clock,
  Loader2,
  X,
  LayoutGrid,
  CreditCard,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import {
  fetchProjects,
  createProject,
  toggleStarProject,
  deleteProject,
} from '../store/projectSlice.js';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, loading, error } = useSelector((s) => s.projects);

  const [filter, setFilter] = useState('all'); // 'all' | 'starred'
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    dispatch(fetchProjects(filter));
  }, [dispatch, filter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const res = await dispatch(
      createProject({ name: name.trim(), description: description.trim() })
    );
    setCreating(false);
    if (createProject.fulfilled.match(res)) {
      setShowCreate(false);
      setName('');
      setDescription('');
      navigate(`/workspace/${res.payload._id}`);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    await dispatch(deleteProject(confirmDelete._id));
    setDeleting(false);
    setConfirmDelete(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Navbar />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Sidebar */}
        <aside className="hidden md:flex w-56 flex-col p-4 border-r border-zinc-200 dark:border-zinc-800 gap-1 shrink-0">
          <button
            onClick={() => setFilter('all')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition ${
              filter === 'all'
                ? 'bg-[#065AA6] text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
            }`}
            type="button"
          >
            <LayoutGrid className="w-4 h-4" /> All Projects
          </button>
          <button
            onClick={() => setFilter('starred')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition ${
              filter === 'starred'
                ? 'bg-[#065AA6] text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
            }`}
            type="button"
          >
            <Star className="w-4 h-4" /> Starred
          </button>
          <button
            onClick={() => navigate('/pricing')}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-tight text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition mt-2"
            type="button"
          >
            <CreditCard className="w-4 h-4" /> Credits & Pricing
          </button>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-6">
          <div className="mb-7 p-6 rounded-3xl text-white flex flex-wrap items-center justify-between gap-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #065AA6 0%, #0C75CC 60%, #2B9EEB 100%)' }}>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/75 mb-1">
                Workspace
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em]">
                {filter === 'starred' ? 'Starred Projects' : 'Your Projects'}
              </h1>
              <p className="text-xs text-white/80 mt-1">
                Create a workspace or reopen an existing project.
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.06em] bg-[#D7FF5A] hover:bg-[#c8f542] text-zinc-950 transition cursor-pointer"
              type="button"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" /> New Project
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-20 flex items-center justify-center gap-2 text-sm text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> Loading projects...
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl text-center">
              <FolderGit2 className="w-10 h-10 mx-auto text-zinc-500/50 mb-3" />
              <p className="text-sm font-medium">
                {filter === 'starred' ? 'No starred projects yet' : 'No projects yet'}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Create your first project to start coding with the AI agent.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((project) => (
                <motion.div
                  key={project._id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 hover:border-[#0C75CC] transition cursor-pointer flex flex-col justify-between min-h-[155px]"
                  onClick={() => navigate(`/workspace/${project._id}`)}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm truncate">{project.name}</h3>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() =>
                            dispatch(
                              toggleStarProject({ id: project._id, starred: !project.starred })
                            )
                          }
                          className={`p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition ${
                            project.starred ? 'text-amber-400' : 'text-zinc-500'
                          }`}
                          title={project.starred ? 'Unstar' : 'Star'}
                          type="button"
                        >
                          <Star
                            className="w-4 h-4"
                            fill={project.starred ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(project)}
                          className="p-1.5 rounded-md text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition"
                          title="Delete project"
                          type="button"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-zinc-500 line-clamp-2">
                      {project.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Clock className="w-3 h-3" />
                    <span>
                      Updated {new Date(project.updatedAt || project.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Create New Project</h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
                type="button"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Project Name</label>
                <input
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="my-awesome-app"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Description (optional)</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary of what you're building"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 outline-none focus:border-indigo-500 resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-[0.06em] bg-[#D7FF5A] hover:bg-[#c8f542] text-zinc-950 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl">
            <h2 className="text-base font-semibold">Delete Project?</h2>
            <p className="mt-2 text-xs text-zinc-500">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {confirmDelete.name}
              </span>{' '}
              and all of its files?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 flex items-center gap-1.5"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
