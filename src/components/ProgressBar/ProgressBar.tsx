import React from 'react';
import { ProgressBarProps } from '../../types';
import styles from './ProgressBar.module.css';

const ProgressBar: React.FC<ProgressBarProps> = ({ 
  progress, 
  height = 8, 
  color = '#3498db' 
}) => {
  return (
    <div className={styles.progressBarContainer} style={{ height: `${height}px` }}>
      <div 
        className={styles.progressBarFill}
        style={{ 
          width: `${progress}%`,
          backgroundColor: color
        }}
      />
      <div className={styles.progressText}>
        {progress}%
      </div>
    </div>
  );
};

export default ProgressBar;