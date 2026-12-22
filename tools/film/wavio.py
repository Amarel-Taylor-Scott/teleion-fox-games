"""Reads and writes wav files as numbers from -1 to 1, with scipy only."""
import numpy as np
from scipy.io import wavfile
def read(f,always_2d=False):
    sr,x=wavfile.read(f); x=x/{'int16':32768,'int32':2147483648}.get(str(x.dtype),1); return (x[:,None] if always_2d and x.ndim==1 else x),sr
def write(f,x,sr): wavfile.write(f,sr,(np.clip(x,-1,1)*32767).astype('<i2'))
def secs(f): sr,x=wavfile.read(f,mmap=True); return len(x)/sr
