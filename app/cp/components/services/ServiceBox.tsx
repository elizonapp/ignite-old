interface ServiceBoxProps {
    title: string;
    description: string;
    id: string;
    status?: string;
    statusColor?: string;
}

export default function ServiceBox({ title, description, id, status, statusColor }: ServiceBoxProps) {
    return (
        <div className="border border-gray-800 rounded-lg p-6 bg-gray-800/50 backdrop-blur-md shadow-lg hover:border-gray-700 transition-colors">
            <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-200">{title}</h3>
                {status && (
                    <span className={`text-sm font-medium px-2 py-1 rounded-full bg-gray-700/50 ${statusColor || 'text-gray-400'}`}>
                        {status}
                    </span>
                )}
            </div>
            <p className="text-gray-400 mb-4">{description}</p>
            <a 
                href={`/cp/services/manage/${id}`} 
                className="inline-flex items-center text-indigo-400 hover:text-indigo-300 hover:underline transition-colors"
            >
                Manage
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
            </a>
        </div>
    );
}
