from rest_framework import viewsets
from .models import RegisterFirm
from .permissions import IsSuperUser
from .serializer import RegisterFirmSerializer
# Create your views here.



class RegisterFirmViewSet(viewsets.ModelViewSet):
    serializer_class = RegisterFirmSerializer
    queryset = RegisterFirm.objects.all()
    permission_classes = [IsSuperUser]
