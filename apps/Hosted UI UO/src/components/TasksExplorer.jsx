import { useState, useSyncExternalStore } from "react";
import {
  ADD_ONS_VERIFICATION_ACTION_ID,
  AuthFlow,
  findAddonsHubTask,
  getStoredAccessTokenSnapshot,
  getTask,
  isKycAddonPerformActionId,
  KycAddonParentTask,
  subscribeStoredAccessToken,
  TaskDetail,
  TaskList,
} from "@chainit-active/hosted-ui";
import { readStoredKycHubParentId } from "../lib/kycHubSession.js";

export function TasksExplorer() {
  const accessToken = useSyncExternalStore(subscribeStoredAccessToken, getStoredAccessTokenSnapshot, () => null);
  const [view, setView] = useState(() => {
    const hub = readStoredKycHubParentId();
    return hub ? { name: "hub", parentTaskId: hub } : { name: "list" };
  });
  const [taskTab, setTaskTab] = useState("TO-DO");

  if (!accessToken) {
    return <div className="sdk-host"><AuthFlow /></div>;
  }

  const showList = () => setView({ name: "list" });

  if (view.name === "hub") {
    return (
      <>
        <button type="button" className="back-link" onClick={showList}>← All tasks</button>
        <div className="sdk-host">
          <KycAddonParentTask
            parentTaskId={view.parentTaskId}
            onExit={showList}
            onLeafTaskClick={(taskId) => setView({ name: "detail", taskId, hubTaskId: view.parentTaskId })}
          />
        </div>
      </>
    );
  }

  if (view.name === "detail") {
    const back = () => (view.hubTaskId ? setView({ name: "hub", parentTaskId: view.hubTaskId }) : showList());
    return (
      <div className="sdk-host">
        <TaskDetail taskId={view.taskId} onBack={back} onComplete={back} onExit={showList} />
      </div>
    );
  }

  const openTask = (taskId) => {
    const openDetail = () => setView({ name: "detail", taskId, hubTaskId: null });
    getTask(taskId)
      .then(({ task }) => {
        if (!task || isKycAddonPerformActionId(task.actionId)) return openDetail();
        if (task.actionId === ADD_ONS_VERIFICATION_ACTION_ID || findAddonsHubTask(task)) {
          return setView({ name: "hub", parentTaskId: taskId });
        }
        return openDetail();
      })
      .catch(openDetail);
  };

  return (
    <div className="sdk-host">
      <TaskList initialTab={taskTab} onTabChange={setTaskTab} hideKycAddonLeavesOnHome onTaskClick={openTask} />
    </div>
  );
}
