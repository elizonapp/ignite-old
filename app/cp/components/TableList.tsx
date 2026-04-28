"use client";
import { useMemo } from 'react';

interface FieldType {
    label: string | any;
    value: string;
    type?: string;
    valueCSS?: string;
    href?: string;
    customContent?: React.ReactNode;
}

interface ItemType {
    fields?: Array<FieldType>;
}

interface ContentProps {
    sortFunction?: (a: ItemType, b: ItemType) => number;
    items: ItemType[];
}

interface RowProps {
    fields: FieldType[];
}

function Row({ fields }: RowProps) {
    // Filter out fields with type "info"
    const filteredFields = fields.filter(field => field.type !== 'info');
    return (
        <>
            {/* Desktop Row */}
            <div className="flex border-b border-gray-700 hover:bg-gray-700 md:flex-row hidden">
                {filteredFields.map((field, index) => (
                    <div key={`${field.label}-${index}`} className="px-6 py-4 text-gray-400 flex-1">
                        {field.type === 'link' ? (
                            <a href={field.href} className={"text-indigo-400 hover:underline " + (field.valueCSS || "")}>{field.value}</a>
                        ) : (
                            <span className={field.valueCSS || ""}>{field.value}</span>
                        )}
                    </div>
                ))}
            </div>
            {/* Mobile Row */}
            <li className="bg-gray-800 rounded-lg p-4 shadow md:hidden">
                {filteredFields.map((field, index) => (
                    <div key={`${field.label}-${index}`} className="mb-2">
                        <span className="block text-gray-300 font-semibold">{field.label}</span>
                        {field.type === 'link' ? (
                            <a href={field.href} className={"text-indigo-400 hover:underline " + (field.valueCSS || "")}>{field.value}</a>
                        ) : (
                            <span className={"text-gray-400 " + (field.valueCSS || "")}>{field.value}</span>
                        )}
                    </div>
                ))}
            </li>
        </>
    );
}

function TableList({ items, sortFunction, children }: ContentProps & { children?: React.ReactNode }) {
    const sortedItems = useMemo(() => {
        if (sortFunction) {
            return [...items].sort(sortFunction);
        }
        return items;
    }, [items, sortFunction]);

    // Filter out items where any field has type "info"
    const filteredItems = sortedItems.filter(item =>
        item.fields && !item.fields.some(field => field.type === 'info')
    );

    return (
        <div className="h-auto">
            {/* Desktop Table */}
            <div className="hidden md:block">
                <div className="min-w-full border-gray-700/50 bg-gray-800/50 rounded-2xl">
                    {/* Table Header */}
                    <div className="flex border-b border-gray-700">
                        {filteredItems[0]?.fields && filteredItems[0].fields
                            .filter(field => field.type !== 'info')
                            .map((field, index) => (
                                <div key={index} className="px-6 py-3 text-left text-gray-300 flex-1">
                                    <span className="font-semibold">{field.label}</span>
                                </div>
                            ))}
                    </div>
                    {/* Table Rows */}
                    <div>
                        {children ? (
                            children
                        ) : (
                            filteredItems.map(item =>
                                item.fields ? (
                                    <div key={item.fields[0]?.value + '-' + Math.floor(Math.random() * 1000000)} className="flex border-b border-gray-700 hover:bg-gray-700">
                                        {item.fields
                                            .filter(field => field.type !== 'info')
                                            .map((field, index) => (
                                                <div key={`${field.label}-${index}`} className="px-6 py-4 text-gray-400 flex-1">
                                                    {field.type === 'link' ? (
                                                        <a href={field.href} className={"text-indigo-400 hover:underline " + (field.valueCSS || "")}>{field.value}</a>
                                                    ) : field.type === 'custom' && field.customContent ? (
                                                        field.customContent
                                                    ) : (
                                                        <span className={field.valueCSS || ""}>{field.value}</span>
                                                    )}
                                                </div>
                                            ))}
                                    </div>
                                ) : null
                            )
                        )}
                    </div>
                </div>
            </div>
            {/* Mobile List */}
            <div className="md:hidden">
                <ul className="space-y-4">
                    {children || filteredItems.map((item, idx) => (
                        <div key={idx}>
                            {idx !== 0 && (
                            <li className="border-gray-700/50 bg-gray-800/50 rounded-lg p-4 shadow">
                                {item.fields && item.fields
                                    .filter(field => field.type !== 'info')
                                    .map((field, index) => (
                                        <div key={`${field.label}-${index}`} className="mb-2">
                                            <span className="block text-gray-300 font-semibold">{field.label}</span>
                                            {field.type === 'link' ? (
                                                <a href={field.href} className={"text-indigo-400 hover:underline " + (field.valueCSS || "")}>{field.value}</a>
                                            ) : field.type === 'custom' && field.customContent ? (
                                                field.customContent
                                            ) : (
                                                <span className={"text-gray-400 " + (field.valueCSS || "")}>{field.value}</span>
                                            )}
                                        </div>
                                    ))}
                            </li>
                            )}
                        </div>
                    ))}
                </ul>
            </div>
        </div>
    );
}

// Assign Row component to TableList
TableList.Row = Row;

export default TableList;