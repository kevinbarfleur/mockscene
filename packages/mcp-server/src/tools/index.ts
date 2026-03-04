import { autoLayoutTool } from './autoLayout.js';
import { connectionStatusTool } from './connectionStatus.js';
import { createGlobalNoteTool } from './createGlobalNote.js';
import { createArrowTool } from './createArrow.js';
import { createSceneTool } from './createScene.js';
import { createStoryboardTool } from './createStoryboard.js';
import { deleteArrowTool } from './deleteArrow.js';
import { deleteGlobalNoteTool } from './deleteGlobalNote.js';
import { deleteStoryboardTool } from './deleteStoryboard.js';
import { deleteNodesTool } from './deleteNodes.js';
import { duplicateNodesTool } from './duplicateNodes.js';
import { finishWorkingTool } from './finishWorking.js';
import { pingTool } from './ping.js';
import { getAnnotationsTool } from './getAnnotations.js';
import { getNodeNotesTool } from './getNodeNotes.js';
import { getArrowsTool } from './getArrows.js';
import { getJsxTool } from './getJsx.js';
import { getBasicInfoTool } from './getBasicInfo.js';
import { getChildrenTool } from './getChildren.js';
import { getComputedStylesTool } from './getComputedStyles.js';
import { getNodeInfoTool } from './getNodeInfo.js';
import { getScreenshotTool } from './getScreenshot.js';
import { getSelectionTool } from './getSelection.js';
import { getTreeSummaryTool } from './getTreeSummary.js';
import { listGlobalNotesTool } from './listGlobalNotes.js';
import { listStoryboardsTool } from './listStoryboards.js';
import { renameStoryboardTool } from './renameStoryboard.js';
import { renameNodesTool } from './renameNodes.js';
import { replyAnnotationTool } from './replyAnnotation.js';
import { resolveAnnotationTool } from './resolveAnnotation.js';
import { setNodeNoteTool } from './setNodeNote.js';
import { setTextContentTool } from './setTextContent.js';
import { switchStoryboardTool } from './switchStoryboard.js';
import { updateArrowTool } from './updateArrow.js';
import { updateGlobalNoteTool } from './updateGlobalNote.js';
import { updateStylesTool } from './updateStyles.js';
import { writeHtmlTool } from './writeHtml.js';

/** Tools that use the standard (params, bridge) handler signature */
const tools = [
  getBasicInfoTool,
  getSelectionTool,
  getTreeSummaryTool,
  getChildrenTool,
  getNodeInfoTool,
  getComputedStylesTool,
  getScreenshotTool,
  getJsxTool,
  createSceneTool,
  writeHtmlTool,
  updateStylesTool,
  setTextContentTool,
  deleteNodesTool,
  duplicateNodesTool,
  renameNodesTool,
  finishWorkingTool,
  pingTool,
  getAnnotationsTool,
  replyAnnotationTool,
  resolveAnnotationTool,
  listStoryboardsTool,
  switchStoryboardTool,
  createStoryboardTool,
  deleteStoryboardTool,
  renameStoryboardTool,
  createArrowTool,
  updateArrowTool,
  deleteArrowTool,
  getArrowsTool,
  autoLayoutTool,
  connectionStatusTool,
  setNodeNoteTool,
  getNodeNotesTool,
  createGlobalNoteTool,
  updateGlobalNoteTool,
  deleteGlobalNoteTool,
  listGlobalNotesTool,
];

export { tools };
