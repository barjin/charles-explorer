/**
 * Utilities for exporting data into JSON or CSV files.
 */

import { stringify as csvStringify } from "csv-stringify/sync";

export type ExportFormat = 'json' | 'csv';

/**
 * Recursively converts the given (possibly) nested object into a flat object.
 * The resulting keys are dot-separated paths to the original object's values.
 * 
 * Does not modify the original object.
 * @param ob Input object
 * @returns Flattened object
 */
function flattenObject(ob: any) {
    const toReturn: any = {};

    for (const i in ob) {
        if (!Object.prototype.hasOwnProperty.call(ob, i)) continue;

        if ((typeof ob[i]) == 'object' && ob[i] !== null) {
            const flatObject = flattenObject(ob[i]);
            for (const x in flatObject) {
                if (!Object.prototype.hasOwnProperty.call(flatObject, x)) continue;

                toReturn[i + '.' + x] = flatObject[x];
            }
        } else {
            toReturn[i] = ob[i];
        }
    }
    return toReturn;
}

/**
 * Given a collection of objects, returns a string representation of the data in the given format.
 * @param data Data collection, i.e. an array of arbitrary objects (preferably with the same keys).
 * @param format Export format
 * @returns String representation of the data
 */
export function serializeData(data: any[], format: ExportFormat) {
    if (!data) {
        return "";
    }

    switch (format) {
        case 'csv':
            if (!Array.isArray(data)) {
                data = [data];
            }

            return csvStringify(data.map(flattenObject), { header: true });
        default:
            return JSON.stringify(data, null, 4);
    }
}

export function getFileHeaders(filenamePrefix: string, format: ExportFormat) {
    return {
        'Content-Type': format === 'json' ? 'application/json' : 'text/csv',
        'Content-Disposition': `attachment; filename="${filenamePrefix}-${Date.now()}.${format}"`
    };
}