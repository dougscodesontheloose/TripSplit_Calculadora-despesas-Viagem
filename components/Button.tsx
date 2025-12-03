import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'floating';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "px-6 py-3 font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-95";
  
  const variants = {
    // Airbnb 'Rausch' style color
    primary: "bg-[#FF385C] text-white hover:bg-[#D93250] shadow-md hover:shadow-lg rounded-full",
    secondary: "bg-white text-gray-800 border border-gray-300 hover:border-gray-900 hover:bg-gray-50 rounded-full",
    danger: "bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 hover:border-rose-600 rounded-full",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 rounded-lg hover:text-gray-900",
    floating: "fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[#FF385C] text-white shadow-xl hover:shadow-2xl hover:scale-105 z-40 p-0"
  };

  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${widthClass} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};