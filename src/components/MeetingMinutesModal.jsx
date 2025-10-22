import React, { useState, useEffect } from "react";
import { X, Plus, Minus, User, Clock, Calendar } from "lucide-react";
import { database } from "../firebase";
import { ref, get, set, update } from "firebase/database";

const MeetingMinutesModal = ({ 
  meeting, 
  showMinutesModal, 
  setShowMinutesModal, 
  minutesData, 
  setMinutesData,
  editingMinutes,
  setEditingMinutes,
  minutesLoading,
  saveMeetingMinutes,
  canEditMinutes 
}) => {
  const [loading, setLoading] = useState(false);
  const [newNote, setNewNote] = useState({});
  const [newAction, setNewAction] = useState("");
  const [newDecision, setNewDecision] = useState("");
  const [newUserName, setNewUserName] = useState("");

  const meetingId = meeting?.id;

  // Initialize minutes data structure if empty
  useEffect(() => {
    if (showMinutesModal && minutesData && Object.keys(minutesData).length === 0) {
      setMinutesData({
        minutes: [],
        actionItems: [],
        decisions: []
      });
    }
  }, [showMinutesModal, minutesData, setMinutesData]);

  // 📝 Add a note for a specific user
  const addNoteForUser = (userId) => {
    const note = newNote[userId];
    if (!note?.trim()) return;

    const updatedMinutes = (minutesData?.minutes || []).map((m) =>
      m.id === userId
        ? { ...m, notes: [...(m.notes || []), { 
            id: Date.now().toString(), 
            text: note.trim(), 
            timestamp: new Date().toISOString() 
          }] }
        : m
    );

    setMinutesData({ ...minutesData, minutes: updatedMinutes });
    setNewNote({ ...newNote, [userId]: "" });
  };

  // ➖ Remove a specific note
  const removeNoteForUser = (userId, noteId) => {
    const updatedMinutes = (minutesData?.minutes || []).map((m) => {
      if (m.id === userId) {
        const updatedNotes = (m.notes || []).filter((note) => note.id !== noteId);
        return { ...m, notes: updatedNotes };
      }
      return m;
    });
    setMinutesData({ ...minutesData, minutes: updatedMinutes });
  };

  // ➕ Add a new user's minutes
  const addUserMinutes = () => {
    if (!newUserName.trim()) return;
    
    const newUser = {
      id: Date.now().toString(),
      username: newUserName.trim(),
      notes: [],
      addedAt: new Date().toISOString()
    };
    
    setMinutesData({
      ...minutesData,
      minutes: [...(minutesData?.minutes || []), newUser],
    });
    setNewUserName("");
  };

  // ➖ Remove user's minutes
  const removeUserMinutes = (userId) => {
    const updated = (minutesData?.minutes || []).filter((m) => m.id !== userId);
    setMinutesData({ ...minutesData, minutes: updated });
  };

  // ✅ Add action item
  const addActionItem = () => {
    if (!newAction.trim()) return;
    
    const newItem = {
      id: Date.now().toString(),
      text: newAction.trim(),
      completed: false,
      assignedTo: "",
      dueDate: ""
    };
    
    setMinutesData({
      ...minutesData,
      actionItems: [...(minutesData?.actionItems || []), newItem],
    });
    setNewAction("");
  };

  // 🗑 Remove action item
  const removeActionItem = (index) => {
    const updated = (minutesData?.actionItems || []).filter((_, i) => i !== index);
    setMinutesData({ ...minutesData, actionItems: updated });
  };

  // ✅ Add decision
  const addDecision = () => {
    if (!newDecision.trim()) return;
    
    const newDec = {
      id: Date.now().toString(),
      text: newDecision.trim(),
      timestamp: new Date().toISOString()
    };
    
    setMinutesData({
      ...minutesData,
      decisions: [...(minutesData?.decisions || []), newDec],
    });
    setNewDecision("");
  };

  // 🗑 Remove decision
  const removeDecision = (index) => {
    const updated = (minutesData?.decisions || []).filter((_, i) => i !== index);
    setMinutesData({ ...minutesData, decisions: updated });
  };

  // 💾 Save minutes
  const handleSaveMinutes = async () => {
    if (saveMeetingMinutes) {
      await saveMeetingMinutes();
    } else {
      // Fallback save
      const minutesRef = ref(database, `meetingMinutes/${meetingId}`);
      await set(minutesRef, minutesData);
      setEditingMinutes(false);
      alert("Meeting minutes saved successfully!");
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!showMinutesModal) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Meeting Minutes</h3>
            <p className="text-gray-600 mt-1">{meeting?.title}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{new Date(meeting?.date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{meeting?.time}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowMinutesModal(false)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Edit Toggle */}
          <div className="flex justify-between items-center mb-6">
            <div>
              {canEditMinutes ? (
                editingMinutes ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    Editing Mode
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                    View Mode
                  </span>
                )
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  Read Only
                </span>
              )}
            </div>
            
            {canEditMinutes && !editingMinutes && (
              <button
                onClick={() => setEditingMinutes(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Edit Minutes
              </button>
            )}
          </div>

          {/* Participants Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900">Participants</h4>
              <span className="text-sm text-gray-500">
                {(minutesData?.minutes || []).length} participants
              </span>
            </div>

            {(minutesData?.minutes || []).length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No participants added yet</p>
                {editingMinutes && canEditMinutes && (
                  <p className="text-sm text-gray-400 mt-1">Add participants to start taking notes</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {(minutesData?.minutes || []).map((participant) => (
                  <div key={participant.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h5 className="font-semibold text-gray-900">{participant.username}</h5>
                          {participant.addedAt && (
                            <p className="text-xs text-gray-500">
                              Added {formatDate(participant.addedAt)}
                            </p>
                          )}
                        </div>
                      </div>
                      {editingMinutes && canEditMinutes && (
                        <button
                          onClick={() => removeUserMinutes(participant.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Notes for this participant */}
                    <div>
                      <h6 className="font-medium text-gray-700 mb-2">Notes:</h6>
                      {editingMinutes && canEditMinutes ? (
                        <>
                          <div className="flex gap-2 mb-3">
                            <input
                              type="text"
                              value={newNote[participant.id] || ""}
                              onChange={(e) =>
                                setNewNote({ ...newNote, [participant.id]: e.target.value })
                              }
                              placeholder="Add a note..."
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              onKeyPress={(e) =>
                                e.key === "Enter" && addNoteForUser(participant.id)
                              }
                            />
                            <button
                              onClick={() => addNoteForUser(participant.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                              Add
                            </button>
                          </div>

                          <div className="space-y-2">
                            {(participant.notes || []).length > 0 ? (
                              (participant.notes || []).map((note) => (
                                <div
                                  key={note.id}
                                  className="flex items-center justify-between bg-gray-50 rounded-lg p-3"
                                >
                                  <div className="flex-1">
                                    <p className="text-gray-800">{note.text}</p>
                                    {note.timestamp && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {formatDate(note.timestamp)}
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    onClick={() => removeNoteForUser(participant.id, note.id)}
                                    className="p-1 text-red-500 hover:bg-red-100 rounded transition-colors ml-2"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <p className="text-gray-500 italic text-center py-4">
                                No notes added yet
                              </p>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          {(participant.notes || []).length > 0 ? (
                            (participant.notes || []).map((note) => (
                              <div key={note.id} className="bg-gray-50 rounded-lg p-3">
                                <p className="text-gray-800">{note.text}</p>
                                {note.timestamp && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {formatDate(note.timestamp)}
                                  </p>
                                )}
                              </div>
                            ))
                          ) : (
                            <p className="text-gray-500 italic text-center py-4">
                              No notes recorded
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add Participant */}
            {editingMinutes && canEditMinutes && (
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Enter participant name..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === "Enter" && addUserMinutes()}
                />
                <button
                  onClick={addUserMinutes}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Participant
                </button>
              </div>
            )}
          </div>

          {/* Action Items Section */}
          {/* <div className="mb-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Action Items</h4>
            
            <div className="space-y-3">
              {(minutesData?.actionItems || []).length > 0 ? (
                (minutesData?.actionItems || []).map((item, index) => (
                  <div key={item.id || index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${item.completed ? 'bg-green-500' : 'bg-gray-400'}`} />
                      <span className={item.completed ? 'line-through text-gray-500' : 'text-gray-800'}>
                        {item.text}
                      </span>
                    </div>
                    {editingMinutes && canEditMinutes && (
                      <button
                        onClick={() => removeActionItem(index)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic text-center py-4">No action items yet</p>
              )}
            </div>

            {editingMinutes && canEditMinutes && (
              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                  placeholder="Add new action item..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === "Enter" && addActionItem()}
                />
                <button
                  onClick={addActionItem}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            )}
          </div> */}

          {/* Decisions Section */}
          {/* <div className="mb-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Decisions</h4>
            
            <div className="space-y-3">
              {(minutesData?.decisions || []).length > 0 ? (
                (minutesData?.decisions || []).map((decision, index) => (
                  <div key={decision.id || index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                    <div>
                      <p className="text-gray-800">{decision.text}</p>
                      {decision.timestamp && (
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(decision.timestamp)}
                        </p>
                      )}
                    </div>
                    {editingMinutes && canEditMinutes && (
                      <button
                        onClick={() => removeDecision(index)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic text-center py-4">No decisions recorded yet</p>
              )}
            </div>

            {editingMinutes && canEditMinutes && (
              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={newDecision}
                  onChange={(e) => setNewDecision(e.target.value)}
                  placeholder="Add new decision..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === "Enter" && addDecision()}
                />
                <button
                  onClick={addDecision}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            )}
          </div> */}
        </div>

        {/* Footer Buttons */}
        {canEditMinutes && editingMinutes && (
          <div className="border-t border-gray-200 p-6 bg-gray-50">
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setEditingMinutes(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMinutes}
                disabled={minutesLoading}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {minutesLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Minutes'
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MeetingMinutesModal;