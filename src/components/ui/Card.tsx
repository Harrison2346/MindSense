import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hoverable?: boolean;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  hoverable = true, 
  className = '', 
  ...props 
}) => {
  return (
    <div 
      className={`glass-card rounded-2xl p-6 border border-white/5 transition-all duration-300 ${
        hoverable ? 'glass-card-hover' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
