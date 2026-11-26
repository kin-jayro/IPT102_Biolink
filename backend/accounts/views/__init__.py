from .dashboard import *
from .accounts_settings import *
from .appearance import *
from .youtube import *

from django.shortcuts import render

def landing(request):
    return render(request, 'landing.html')

def login(request):
    return render(request, 'login.html')

def signup(request):
    return render(request, 'signup.html')

def home(request):
    return render(request, 'home.html')