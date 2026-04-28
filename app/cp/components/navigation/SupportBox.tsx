import React from 'react';
import Link from 'next/link';
import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';

interface SupportBoxProps {
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
}

export default function SupportBox({ 
  title = "Benötigen Sie Hilfe?",
  description = "Eröffnen Sie ein Support-Ticket.",
  buttonText = "Support kontaktieren",
  buttonHref = "/cp/support/create"
}: SupportBoxProps) {
  return (
    <div className="bg-gray-800/30 rounded-xl border border-gray-600/30 p-4">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-purple-500/20">
          <ChatBubbleLeftRightIcon className="w-5 h-5 text-purple-400" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-medium text-gray-200 mb-1">{title}</h4>
          <p className="text-xs text-gray-400 mb-3">{description}</p>
          <Link href={buttonHref}>
            <button className="text-xs text-purple-400 hover:text-purple-300 font-medium transition-colors">
              {buttonText} →
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
