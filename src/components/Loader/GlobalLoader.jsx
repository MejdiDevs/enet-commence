import React from 'react';
import { motion } from 'framer-motion';

const GlobalLoader = ({ progress }) => {
    return (
        <motion.div
            className="global-loader-container"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
            transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
        >
            <div className="global-loader-content">
                <motion.div
                    className="global-loader-logo-container"
                    animate={{ 
                        y: [0, -10, 0],
                        filter: ["drop-shadow(0 0 10px rgba(255, 140, 0, 0.2))", "drop-shadow(0 0 25px rgba(255, 140, 0, 0.6))", "drop-shadow(0 0 10px rgba(255, 140, 0, 0.2))"]
                    }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                    <img src="/logo.png" alt="ENET'Commence" className="global-loader-logo" />
                </motion.div>
                
                <div className="global-loader-progress-wrapper">
                    <div className="global-loader-progress-track">
                        <motion.div 
                            className="global-loader-progress-fill"
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                        />
                    </div>
                    <motion.div 
                        className="global-loader-progress-text"
                        animate={{ opacity: progress === 100 ? 0 : 1 }}
                    >
                        {Math.floor(progress)}% loaded
                    </motion.div>
                </div>
            </div>
        </motion.div>
    );
};

export default GlobalLoader;
