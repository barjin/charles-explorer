import type { LoaderFunctionArgs } from '@remix-run/node';
import { loader as pageDataLoader } from './index';
import { type ExportFormat, getFileHeaders, serializeData } from '~/utils/export';

/**
 * Returns the data from the parent page in the given format.
 */
export const loader = async (args: LoaderFunctionArgs) => {
    const data = await pageDataLoader(args) as { searchResults: any };
    const format = (new URL(args.request.url).searchParams.get('format') ?? 'json') as ExportFormat;

    return new Response(
        serializeData(data.searchResults, format),
        { headers: getFileHeaders('charles-explorer-search', format) }
    );
};
  