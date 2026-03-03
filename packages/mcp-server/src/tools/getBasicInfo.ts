import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getBasicInfoTool = {
  name: 'mockscene_get_basic_info',
  description:
    'Get essential context about the current Mockscene design document: document name, pages, scene count with dimensions, font families, selection state, and annotation summary.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getBasicInfo');
  },
};

export { getBasicInfoTool };
