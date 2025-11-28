
import React from 'react';
import { XIcon } from './Icons';

// FIX: Added 'size' to ButtonProps to allow for different button sizes.
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({ children, className, variant = 'primary', size = 'md', ...props }) => {
  // FIX: Separated padding/sizing from base classes and added size prop to support different button dimensions.
  const baseClasses = 'rounded-md font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed';
  const variantClasses = {
    primary: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
    secondary: 'bg-green-100 text-green-800 hover:bg-green-200 focus:ring-green-500',
    danger: 'bg-green-800 text-white hover:bg-green-900 focus:ring-green-700',
  };
  const sizeClasses = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-4 py-2',
  };

  return (
    <button className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input: React.FC<InputProps> = ({ className, ...props }) => {
  return (
    <input
      className={`w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40 ${className}`}
      {...props}
    />
  );
};


interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
}
  
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
  
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
        <div className="relative w-full max-w-lg p-6 bg-white rounded-lg shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between pb-3 border-b">
            <h3 className="text-2xl font-semibold text-gray-900">{title}</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
              <XIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    );
};

export const Spinner: React.FC<{className?: string}> = ({className}) => (
    <div className={`animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 ${className}`}></div>
);
